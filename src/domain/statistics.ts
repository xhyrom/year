import type { ActivityYear } from './activityStats'
import { messageSignals } from './habits'
import { buildPeople } from './people'
import type {
  ChannelMeta,
  HabitStats,
  MomentPlace,
  PeriodStats,
  Profile,
  RankedEmoji,
  RankedItem,
  RewindMessage,
} from './rewind'

const EMOJI_PATTERN = /\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu
const CUSTOM_EMOJI_PATTERN = /<a?:([A-Za-z0-9_]+):(\d+)>/g
const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu

function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function dayOrdinal(key: string): number {
  const [year, month, day] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / 86_400_000
}

function longestRun(days: Iterable<string>): number {
  const ordered = [...new Set(days)].map(dayOrdinal).sort((a, b) => a - b)
  let longest = 0
  let current = 0
  let previous = Number.NaN
  for (const day of ordered) {
    current = day === previous + 1 ? current + 1 : 1
    longest = Math.max(longest, current)
    previous = day
  }
  return longest
}

export function channelLabel(channel: ChannelMeta | undefined, channelId: string): string {
  if (!channel) return `Channel • ${channelId.slice(-4)}`
  if (channel.type === 'guild') return `#${channel.name || channelId.slice(-4)}`
  if (channel.type === 'dm') return channel.recipientNames?.filter(Boolean).join(', ') || channel.name || 'Direct message'
  if (channel.type === 'group') return channel.name || channel.recipientNames?.filter(Boolean).join(', ') || 'Group message'
  return channel.name || `Channel • ${channelId.slice(-4)}`
}

function rankedItems(counts: Map<string, RankedItem>): RankedItem[] {
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'sk') || a.id.localeCompare(b.id))
}

function findEmoji(contents: string, counts: Map<string, RankedEmoji>): void {
  for (const match of contents.matchAll(CUSTOM_EMOJI_PATTERN)) {
    const value = `:${match[1]}:`
    const current = counts.get(value) ?? { value, label: value, count: 0, custom: true }
    current.count += 1
    counts.set(value, current)
  }
  for (const match of contents.matchAll(EMOJI_PATTERN)) {
    const value = match[0]
    const current = counts.get(value) ?? { value, label: value, count: 0, custom: false }
    current.count += 1
    counts.set(value, current)
  }
}

export interface FinishContext {
  firstYearByChannel?: Map<string, number>
  firstYearByGuild?: Map<string, number>
  personNames?: Map<string, string>
  channels?: Map<string, ChannelMeta>
  activity?: ActivityYear | null
}

export interface StatsAccumulator {
  add: (message: RewindMessage, channel?: ChannelMeta) => void
  finish: (context?: FinishContext) => PeriodStats
}

function lengthBucket(words: number): number {
  if (words <= 1) return 0
  if (words <= 5) return 1
  if (words <= 20) return 2
  if (words <= 50) return 3
  return 4
}

function longestSilence(days: Iterable<string>): PeriodStats['moments']['longestSilence'] {
  const ordered = [...new Set(days)].sort()
  let best: PeriodStats['moments']['longestSilence'] = null
  for (let index = 1; index < ordered.length; index += 1) {
    const gap = dayOrdinal(ordered[index]) - dayOrdinal(ordered[index - 1]) - 1
    if (gap > 0 && gap > (best?.days ?? 0)) best = { days: gap, lastActive: ordered[index - 1], comeback: ordered[index] }
  }
  return best
}

export function createStatsAccumulator(profile: Profile, year: number, channels?: Map<string, ChannelMeta>): StatsAccumulator {
  const daily = new Map<string, number>()
  const conversations = new Map<string, RankedItem>()
  const servers = new Map<string, RankedItem>()
  const emoji = new Map<string, RankedEmoji>()
  const hourly = Array.from({ length: 24 }, () => 0)
  const weekdays = Array.from({ length: 7 }, () => 0)
  const monthly = Array.from({ length: 12 }, () => 0)
  let messageCount = 0
  let wordCount = 0
  let characterCount = 0
  let attachmentCount = 0
  let messagesWithAttachments = 0
  let dmCount = 0
  let nightCount = 0
  const habits: HabitStats = {
    questionMessages: 0, laughMessages: 0, capsMessages: 0, linkMessages: 0, gifMessages: 0, topDomains: [],
    lengthBuckets: [0, 0, 0, 0, 0], longestMessageWords: 0, mentionCount: 0, everyoneMentions: 0, mostMentioned: null,
  }
  const domains = new Map<string, number>()
  const hourSlots = new Map<string, number>()
  const seenChannels = new Map<string, ChannelMeta>()
  const messagesByChannel = new Map<string, number>()
  const mentionsByUser = new Map<string, number>()
  const groupMentions = new Map<string, Map<string, number>>()
  const groupHourly = new Map<string, number[]>()
  const kindCounts = { guild: 0, dm: 0, group: 0 }
  let first: { time: number; place: MomentPlace } | null = null
  let last: { time: number; place: MomentPlace } | null = null

  const add = (message: RewindMessage, suppliedChannel?: ChannelMeta) => {
    const date = new Date(message.timestamp)
    if (Number.isNaN(date.getTime()) || date.getFullYear() !== year) return
    messageCount += 1
    const key = dayKey(date)
    daily.set(key, (daily.get(key) ?? 0) + 1)
    hourly[date.getHours()] += 1
    weekdays[(date.getDay() + 6) % 7] += 1
    monthly[date.getMonth()] += 1
    if (date.getHours() >= 22 || date.getHours() < 6) nightCount += 1

    const contents = message.contents ?? ''
    const words = contents.replace(CUSTOM_EMOJI_PATTERN, ' ').match(WORD_PATTERN)?.length ?? 0
    wordCount += words
    if (words > 0) habits.lengthBuckets[lengthBucket(words)] += 1
    habits.longestMessageWords = Math.max(habits.longestMessageWords, words)
    const signals = messageSignals(contents)
    if (signals.question) habits.questionMessages += 1
    if (signals.laugh) habits.laughMessages += 1
    if (signals.caps) habits.capsMessages += 1
    if (signals.links.length > 0) habits.linkMessages += 1
    if (signals.links.some((link) => link.gif)) habits.gifMessages += 1
    for (const link of signals.links) domains.set(link.domain, (domains.get(link.domain) ?? 0) + 1)
    habits.mentionCount += signals.mentions.length
    const channel = suppliedChannel ?? channels?.get(message.channelId)
    if (channel) seenChannels.set(message.channelId, channel)
    messagesByChannel.set(message.channelId, (messagesByChannel.get(message.channelId) ?? 0) + 1)
    for (const mentioned of signals.mentions) {
      if (mentioned === profile.id) continue
      mentionsByUser.set(mentioned, (mentionsByUser.get(mentioned) ?? 0) + 1)
      if (channel?.type === 'group') {
        const inGroup = groupMentions.get(message.channelId) ?? new Map<string, number>()
        inGroup.set(mentioned, (inGroup.get(mentioned) ?? 0) + 1)
        groupMentions.set(message.channelId, inGroup)
      }
    }
    if (channel?.type === 'group') {
      const hours = groupHourly.get(message.channelId) ?? Array.from({ length: 24 }, () => 0)
      hours[date.getHours()] += 1
      groupHourly.set(message.channelId, hours)
    }
    habits.everyoneMentions += signals.everyone
    const slot = `${key}|${String(date.getHours()).padStart(2, '0')}`
    hourSlots.set(slot, (hourSlots.get(slot) ?? 0) + 1)
    characterCount += Array.from(contents).length
    attachmentCount += message.attachments.length
    if (message.attachments.length > 0) messagesWithAttachments += 1
    findEmoji(contents, emoji)

    if (channel?.type === 'dm' || channel?.type === 'group') dmCount += 1
    if (channel?.type === 'guild' || channel?.type === 'dm' || channel?.type === 'group') kindCounts[channel.type] += 1
    const conversation = conversations.get(message.channelId) ?? {
      id: message.channelId,
      label: channelLabel(channel, message.channelId),
      count: 0,
      kind: channel?.type ?? 'unknown',
      guildName: channel?.guildName,
    }
    conversation.count += 1
    conversations.set(message.channelId, conversation)
    const time = date.getTime()
    const place: MomentPlace = { timestamp: date.toISOString(), placeId: message.channelId, placeLabel: conversation.label, kind: conversation.kind ?? 'unknown' }
    if (!first || time < first.time) first = { time, place }
    if (!last || time >= last.time) last = { time, place }

    if (channel?.guildId) {
      const server = servers.get(channel.guildId) ?? {
        id: channel.guildId,
        label: channel.guildName || `Server • ${channel.guildId.slice(-4)}`,
        count: 0,
        kind: 'guild' as const,
      }
      server.count += 1
      servers.set(channel.guildId, server)
    }
  }

  const finish = (context?: FinishContext): PeriodStats => {
    const peakEntry = [...hourSlots.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    const [peakDate, peakHour] = peakEntry ? peakEntry[0].split('|') : ['', '']
    const topDomains = [...domains.entries()]
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain))
      .slice(0, 5)
    const mostMentionedEntry = [...mentionsByUser.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    const mostMentioned = mostMentionedEntry ? {
      id: mostMentionedEntry[0],
      label: context?.personNames?.get(mostMentionedEntry[0]) ?? 'Someone you mention a lot',
      count: mostMentionedEntry[1],
    } : null
    const newConversations = [...conversations.keys()].filter((id) => context?.firstYearByChannel?.get(id) === year).length
    const newServers = [...servers.keys()].filter((id) => context?.firstYearByGuild?.get(id) === year).length
    const share = (count: number) => messageCount ? count / messageCount : 0
    const busiestDayEntry = [...daily.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    const busiestMonthIndex = monthly.reduce((best, count, index) => count > monthly[best] ? index : best, 0)
    const topEmojis = [...emoji.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    const emojiCount = topEmojis.reduce((sum, item) => sum + item.count, 0)
    const voiceMinutesByChannel = context?.activity?.voiceMinutesByChannel ?? null
    const peopleChannels = new Map(seenChannels)
    for (const channelId of voiceMinutesByChannel?.keys() ?? []) {
      const channel = context?.channels?.get(channelId) ?? channels?.get(channelId)
      if (channel && !peopleChannels.has(channelId)) peopleChannels.set(channelId, channel)
    }
    return {
      year,
      profile,
      messageCount,
      wordCount,
      characterCount,
      attachmentCount,
      emojiCount,
      activeDays: daily.size,
      longestStreak: longestRun(daily.keys()),
      dmRatio: messageCount ? dmCount / messageCount : 0,
      nightRatio: messageCount ? nightCount / messageCount : 0,
      emojiPerMessage: messageCount ? emojiCount / messageCount : 0,
      attachmentRatio: messageCount ? attachmentCount / messageCount : 0,
      attachmentMessageRatio: messageCount ? messagesWithAttachments / messageCount : 0,
      averageWords: messageCount ? wordCount / messageCount : 0,
      uniqueServers: servers.size,
      uniqueConversations: conversations.size,
      hourly,
      weekdays,
      monthly,
      daily: [...daily.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, count]) => ({ date, count })),
      busiestDay: busiestDayEntry ? { date: busiestDayEntry[0], count: busiestDayEntry[1] } : null,
      busiestMonth: messageCount ? { month: busiestMonthIndex, count: monthly[busiestMonthIndex] } : null,
      topConversations: rankedItems(conversations).slice(0, 10),
      topServers: rankedItems(servers).slice(0, 10),
      topEmojis: topEmojis.slice(0, 10),
      habits: { ...habits, lengthBuckets: [...habits.lengthBuckets] as HabitStats['lengthBuckets'], topDomains, mostMentioned },
      moments: {
        firstMessage: first?.place ?? null,
        lastMessage: last?.place ?? null,
        peakHour: peakEntry ? { date: peakDate, hour: Number(peakHour), count: peakEntry[1] } : null,
        longestSilence: longestSilence(daily.keys()),
        newConversations,
        newServers,
      },
      people: buildPeople({
        channels: peopleChannels,
        personNames: context?.personNames ?? new Map(),
        messagesByChannel,
        mentionsByUser,
        groupMentions,
        groupHourly,
        voiceMinutesByChannel,
        messageCount,
        split: { servers: share(kindCounts.guild), dms: share(kindCounts.dm), groups: share(kindCounts.group) },
        voiceSplit: context?.activity?.voiceSplit ?? null,
      }),
      activity: context?.activity?.stats ?? null,
    }
  }

  return { add, finish }
}

export function aggregateMessages(
  messages: RewindMessage[],
  channels: Map<string, ChannelMeta>,
  profile: Profile,
  year: number,
  context?: FinishContext,
): PeriodStats {
  const accumulator = createStatsAccumulator(profile, year, channels)
  for (const message of messages) accumulator.add(message)
  return accumulator.finish(context)
}

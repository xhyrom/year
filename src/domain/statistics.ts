import type {
  ChannelMeta,
  PeriodStats,
  Profile,
  RankedEmoji,
  RankedItem,
  RewindMessage,
} from './rewind'

const EMOJI_PATTERN = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu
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

function channelLabel(channel: ChannelMeta | undefined, channelId: string): string {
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

export interface StatsAccumulator {
  add: (message: RewindMessage, channel?: ChannelMeta) => void
  finish: () => PeriodStats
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
    wordCount += contents.replace(CUSTOM_EMOJI_PATTERN, ' ').match(WORD_PATTERN)?.length ?? 0
    characterCount += Array.from(contents).length
    attachmentCount += message.attachments.length
    if (message.attachments.length > 0) messagesWithAttachments += 1
    findEmoji(contents, emoji)

    const channel = suppliedChannel ?? channels?.get(message.channelId)
    if (channel?.type === 'dm' || channel?.type === 'group') dmCount += 1
    const conversation = conversations.get(message.channelId) ?? {
      id: message.channelId,
      label: channelLabel(channel, message.channelId),
      count: 0,
      kind: channel?.type ?? 'unknown',
      guildName: channel?.guildName,
    }
    conversation.count += 1
    conversations.set(message.channelId, conversation)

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

  const finish = (): PeriodStats => {
    const busiestDayEntry = [...daily.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    const busiestMonthIndex = monthly.reduce((best, count, index) => count > monthly[best] ? index : best, 0)
    const topEmojis = [...emoji.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    const emojiCount = topEmojis.reduce((sum, item) => sum + item.count, 0)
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
      busiestDay: busiestDayEntry ? { date: busiestDayEntry[0], count: busiestDayEntry[1] } : null,
      busiestMonth: messageCount ? { month: busiestMonthIndex, count: monthly[busiestMonthIndex] } : null,
      topConversations: rankedItems(conversations).slice(0, 10),
      topServers: rankedItems(servers).slice(0, 10),
      topEmojis: topEmojis.slice(0, 10),
    }
  }

  return { add, finish }
}

export function aggregateMessages(
  messages: RewindMessage[],
  channels: Map<string, ChannelMeta>,
  profile: Profile,
  year: number,
): PeriodStats {
  const accumulator = createStatsAccumulator(profile, year, channels)
  for (const message of messages) accumulator.add(message)
  return accumulator.finish()
}

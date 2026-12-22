import type { ActivityEvent } from '../import/activityEvents'
import { createActivityAccumulator } from './activityStats'
import { buildPrivateInsights } from './privateInsights'
import { createStatsAccumulator } from './statistics'
import type { AnalysisResult, ChannelMeta, PeriodStats, Profile, RewindMessage } from './rewind'

const profile: Profile = { id: 'demo-user', username: 'signal_seeker', displayName: 'Alex' }

const MIMA = '2001'
const NICO = '2002'
const SAM = '2003'
const ARI = '2004'

const channels = new Map<string, ChannelMeta>([
  ['night-radio', { id: 'night-radio', name: 'night-radio', guildId: 'night-fm', guildName: 'Night FM', type: 'guild', recipients: [] }],
  ['memes', { id: 'memes', name: 'meme-lab', guildId: 'night-fm', guildName: 'Night FM', type: 'guild', recipients: [] }],
  ['side-quests', { id: 'side-quests', name: 'side-quests', guildId: 'side-quest', guildName: 'Side Quest', type: 'guild', recipients: [] }],
  ['mima', { id: 'mima', type: 'dm', recipients: [MIMA], recipientNames: ['Mima'] }],
  ['weekend', { id: 'weekend', name: 'Weekend Crew', type: 'group', recipients: [NICO, SAM, ARI], recipientNames: ['Nico', 'Sam', 'Ari'] }],
])

const personNames = new Map([[MIMA, 'Mima'], [NICO, 'Nico'], [SAM, 'Sam'], [ARI, 'Ari']])
const serverNames = new Map([['night-fm', 'Night FM'], ['side-quest', 'Side Quest']])
const firstYearByChannel = new Map([['night-radio', 2024], ['memes', 2024], ['side-quests', 2025], ['mima', 2024], ['weekend', 2024]])
const firstYearByGuild = new Map([['night-fm', 2024], ['side-quest', 2025]])

const snippets = [
  'I really did not see this coming today 😭',
  'Listen, I have a new side quest 🔥',
  'Five more minutes and then I am going to sleep',
  'You have to see this 👀',
  'Good morning, any plans for the weekend?',
  'I found a completely new rabbit hole today',
  'Exactly this! <:signal:123>',
  'yes',
  'The picture says it all',
  'Quick update: it works ✨',
  'WAIT WHAT NO WAY',
  'One more and then I am really done',
  'Look at this https://www.youtube.com/watch?v=demo',
  'HAHA no way, that is great',
  'ok 😂',
  'https://tenor.com/view/demo-dance',
  'So the plan is simple: we meet at eight, play until someone falls asleep, and whoever loses has to explain the whole story to the others tomorrow',
]

/** Small seeded generator (mulberry32), so the demo looks irregular but never changes. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Picks an index as often as its weight says. */
function weightedPicker(weights: number[], random: () => number): () => number {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return () => {
    let rest = random() * total
    const index = weights.findIndex((weight) => (rest -= weight) < 0)
    return index === -1 ? weights.length - 1 : index
  }
}

interface DemoYear {
  messages: number
  /** Relative activity per hour of the day, from midnight. */
  hours: number[]
  /** Relative activity per month. */
  months: number[]
  /** Days off and slow stretches: first and last day of the year, and how much activity is left. */
  quiet: [from: number, to: number, activity: number][]
  /** Days of the year when something happened. */
  spikes: number[]
}

const demoYears: Record<number, DemoYear> = {
  2025: {
    messages: 1_426,
    hours: [13, 9, 5, 2, .5, .2, .2, .3, .6, 1, 1.2, 1.2, 1.8, 1.5, 1.2, 1.5, 1.8, 2.4, 3, 4, 5.5, 8, 15, 18],
    months: [1, .8, 1.1, 1.2, .9, .6, .7, 1, .9, 1.4, 1.6, 1.3],
    quiet: [[36, 43, .1], [158, 170, .15], [196, 208, 0], [258, 262, .1]],
    spikes: [74, 131, 235, 304, 318, 354],
  },
  2024: {
    messages: 842,
    hours: [3, 1, .5, 0, 0, 0, .5, 2, 3, 3, 3, 4, 5, 4, 4, 6, 8, 9, 11, 12, 12, 9, 6, 4],
    months: [.5, .6, .8, .7, 1, 1.2, 1.4, 1.1, .8, .9, 1, 1.2],
    quiet: [[20, 31, .1], [92, 97, 0], [250, 259, .1]],
    spikes: [150, 189, 341, 366], // 366: New Year's Eve of a leap year
  },
}

/** Relative activity from Sunday to Saturday. */
const weekdayActivity = [1.3, .7, .6, .75, .85, 1.7, 2]
/** Relative share of each channel, in the order of `channels`. */
const channelActivity = [30, 17, 14, 18, 21]

function demoMessages(year: number): RewindMessage[] {
  const { messages, hours, months, quiet, spikes } = demoYears[year]
  const random = seeded(year)
  const length = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000
  const days = Array.from({ length }, (_, index) => {
    const day = index + 1
    const date = new Date(year, 0, day)
    const slow = quiet.find(([from, to]) => day >= from && day <= to)?.[2] ?? 1
    // Squaring the random part leaves many calm days and a few busy ones.
    return months[date.getMonth()] * weekdayActivity[date.getDay()] * (.1 + 1.6 * random() ** 1.5) * slow + (spikes.includes(day) ? 4 : 0)
  })
  const pickDay = weightedPicker(days, random)
  const pickHour = weightedPicker(hours, random)
  const pickChannel = weightedPicker(channelActivity, random)
  const channelIds = [...channels.keys()]
  let weekendSeen = 0
  return Array.from({ length: messages }, (_, index) => {
    const channelId = channelIds[pickChannel()]
    // Nico lives only in the group chat; its messages and voice time, not pings, make them the sidekick.
    const ping = channelId === 'weekend' && weekendSeen++ % 10 === 0 ? `<@${NICO}> ` : ''
    return {
      id: `demo-${year}-${index}`,
      timestamp: new Date(year, 0, pickDay() + 1, pickHour(), Math.floor(random() * 60)).toISOString(),
      contents: ping + snippets[Math.floor(random() ** 1.3 * snippets.length)],
      attachments: index % 17 === 0 ? ['demo-image.png'] : [],
      channelId,
    }
  })
}

const at = (year: number, day: number, hour: number, minute = 0): number => new Date(year, 0, day, hour, minute).getTime()

/** Synthetic activity-log events, fed through the same accumulator as a real import. */
function demoActivity(year: number): ActivityEvent[] {
  const events: ActivityEvent[] = []
  const lengths = [40, 60, 80, 50, 70]
  for (let index = 0; index < 36; index += 1) {
    const start = at(year, index * 9 + 1, [21, 22, 23][index % 3], (index * 7) % 60)
    const place = index % 3 === 0 ? { channelId: 'night-radio', guildId: 'night-fm' } : { channelId: 'weekend' }
    events.push({ type: 'join_voice_channel', time: start, ...place })
    events.push({ type: 'leave_voice_channel', time: start + lengths[index % lengths.length] * 60_000, ...place })
  }
  for (let index = 0; index < 90; index += 1) {
    const start = at(year, index * 3 + 1, 20, index % 30)
    const os = index % 3 === 0 ? 'Android' : 'Windows'
    events.push({ type: 'session_start', time: start, os })
    events.push({ type: 'session_end', time: start + 45 * 60_000, os })
  }
  for (let index = 0; index < 1_100; index += 1) {
    events.push({ type: 'app_opened', time: at(year, (index * 13) % 360 + 1, [23, 23, 0, 10, 14, 18][index % 6], index % 60) })
  }
  const emoji = ['🔥', '🔥', '😂', '👀', 'signal', '✨', '😂']
  for (let index = 0; index < 380; index += 1) {
    events.push({ type: 'add_reaction', time: at(year, (index * 7) % 360 + 1, 12 + (index % 10), index % 60), emojiName: emoji[index % emoji.length] })
  }
  const repeat = (type: ActivityEvent['type'], count: number, step: number) => {
    for (let index = 0; index < count; index += 1) events.push({ type, time: at(year, (index * step) % 360 + 1, 9 + (index % 12), index % 60) })
  }
  repeat('guild_joined', 3, 90)
  repeat('application_command_used', 57, 6)
  repeat('message_edited', 64, 5)
  repeat('notification_clicked', 140, 2)
  repeat('app_crashed', 2, 150)
  repeat('login_successful', 18, 19)
  repeat('captcha_served', 1, 1)
  repeat('email_opened', 9, 37)
  repeat('premium_upsell_viewed', 22, 16)
  return events
}

export function createDemoAnalysis(): AnalysisResult {
  const yearOptions = [2025, 2024]
  const events = demoActivity(2025)
  const activity = createActivityAccumulator({
    seenTypes: new Set(events.map((event) => event.type)),
    channels,
    serverNames,
    serversNow: 4,
  })
  for (const event of events) activity.add(event)

  const years = Object.fromEntries(yearOptions.map((year): [number, PeriodStats] => {
    const stats = createStatsAccumulator(profile, year, channels)
    for (const message of demoMessages(year)) stats.add(message)
    return [year, stats.finish({
      firstYearByChannel,
      firstYearByGuild,
      personNames,
      channels,
      activity: year === 2025 ? activity.finishYear(year) : null,
    })]
  }))

  const privateInsights = buildPrivateInsights({
    user: {
      age_assurance: { estimated_age_group: 'Demo · 18-24', inferred_age_group: 'Demo · 25-34' },
      predicted_age: 'Demo · 24',
      relationships: [...Array.from({ length: 24 }, () => ({ type: 1 })), { type: 2 }],
      connections: [{ type: 'spotify' }, { type: 'steam' }],
    },
    payments: Array.from({ length: 12 }, (_, month) => ({ status: 1, amount: 499, currency: 'eur', created_at: `2025-${String(month + 1).padStart(2, '0')}-15T12:00:00Z` })),
    years: yearOptions,
    counters: activity.privateCounters,
    adTraits: [{ label: 'Game genres', values: ['Demo trait: gaming'] }, { label: 'Music and audio genres', values: ['Demo trait: music'] }],
  })

  return { profile, years, yearOptions, warnings: [], source: 'demo', activityStream: 'analytics', privateInsights }
}

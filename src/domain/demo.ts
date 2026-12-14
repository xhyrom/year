import { aggregateMessages } from './statistics'
import type { AnalysisResult, ChannelMeta, Profile, RewindMessage } from './rewind'

const profile: Profile = { id: 'demo-user', username: 'signal_seeker', displayName: 'Alex' }

const channels = new Map<string, ChannelMeta>([
  ['night-radio', { id: 'night-radio', name: 'night-radio', guildId: 'night-fm', guildName: 'Night FM', type: 'guild', recipients: [] }],
  ['memes', { id: 'memes', name: 'meme-lab', guildId: 'night-fm', guildName: 'Night FM', type: 'guild', recipients: [] }],
  ['side-quests', { id: 'side-quests', name: 'side-quests', guildId: 'side-quest', guildName: 'Side Quest', type: 'guild', recipients: [] }],
  ['mima', { id: 'mima', type: 'dm', recipients: ['mima-id'], recipientNames: ['Mima'] }],
  ['weekend', { id: 'weekend', name: 'Weekend Crew', type: 'group', recipients: ['a', 'b', 'c'], recipientNames: ['Mima', 'Nico', 'Sam'] }],
])

const channelIds = [...channels.keys()]
const snippets = [
  'I really did not see this coming today 😭',
  'Listen, I have a new side quest 🔥',
  'Five more minutes and then I am going to sleep',
  'You have to see this 👀',
  'Good morning, any plans for the weekend?',
  'I found a completely new rabbit hole today',
  'Exactly this! <:signal:123>',
  'The picture says it all',
  'Quick update: it works ✨',
  'One more and then I am really done',
]

function demoMessages(year: number): RewindMessage[] {
  const count = year === 2025 ? 1_426 : 842
  return Array.from({ length: count }, (_, index) => {
    const lateNight = index % 3 !== 0
    const hour = lateNight ? [23, 0, 1, 22][index % 4] : [10, 14, 18][index % 3]
    const day = (index * 11) % 350 + 1
    return {
      id: `demo-${year}-${index}`,
      timestamp: new Date(year, 0, day, hour, index % 60).toISOString(),
      contents: snippets[index % snippets.length],
      attachments: index % 17 === 0 ? ['demo-image.png'] : [],
      channelId: channelIds[(index * 3) % channelIds.length],
    }
  })
}

export function createDemoAnalysis(): AnalysisResult {
  const yearOptions = [2025, 2024]
  const years = Object.fromEntries(yearOptions.map((year) => [year, aggregateMessages(demoMessages(year), channels, profile, year)]))
  return { profile, years, yearOptions, warnings: [], source: 'demo', activityStream: null, privateInsights: { years: {}, allTime: { spend: [], counters: null }, ageSignals: null, adTraits: null, account: null } }
}

export interface Profile {
  id: string
  username: string
  displayName: string
  avatarDataUrl?: string
}

export type ChannelKind = 'guild' | 'dm' | 'group' | 'unknown'

export interface ChannelMeta {
  id: string
  name?: string
  guildId?: string
  guildName?: string
  type: ChannelKind
  recipients: string[]
  recipientNames?: string[]
}

export interface RewindMessage {
  id: string
  timestamp: string
  contents: string
  attachments: string[]
  channelId: string
}

export interface RankedItem {
  id: string
  label: string
  count: number
  kind?: ChannelKind
  guildName?: string
}

export interface RankedEmoji {
  value: string
  label: string
  count: number
  custom: boolean
}

export interface BusiestDay {
  date: string
  count: number
}

export interface BusiestMonth {
  month: number
  count: number
}

export interface RankedDomain { domain: string; count: number }
export interface HabitStats {
  questionMessages: number; laughMessages: number; capsMessages: number
  linkMessages: number; gifMessages: number; topDomains: RankedDomain[]
  lengthBuckets: [number, number, number, number, number]
  longestMessageWords: number; mentionCount: number; everyoneMentions: number
  mostMentioned: { id: string; label: string; count: number } | null
}
export interface MomentPlace { timestamp: string; placeId: string; placeLabel: string; kind: ChannelKind }
export interface MomentStats {
  firstMessage: MomentPlace | null; lastMessage: MomentPlace | null
  peakHour: { date: string; hour: number; count: number } | null
  longestSilence: { days: number; lastActive: string; comeback: string } | null
  newConversations: number; newServers: number
}
export interface ConversationSplit { servers: number; dms: number; groups: number }
export interface PersonScore {
  id: string; label: string; score: number
  dmMessages: number; dmVoiceMinutes: number | null; mentions: number
  groupMessages: number; groupVoiceMinutes: number | null
}
export interface CrewStats {
  id: string; label: string; members: string[]; messages: number; share: number
  voiceMinutes: number | null; topMention: string | null; busiestHour: number | null
}
export interface PeopleStats { sidekick: PersonScore | null; crews: CrewStats[]; split: ConversationSplit; voiceSplit: ConversationSplit | null }
export interface VoiceStats {
  minutes: number; days: number; longest: { minutes: number; date: string } | null
  nightShare: number; topPlaces: RankedItem[]
}
export interface ActivityStats {
  voice: VoiceStats | null
  app: { opens: number | null; busiestOpenHour: number | null; sessionMinutes: number | null
         devices: { desktop: number; mobile: number; other: number } | null }
  reactions: { count: number; top: RankedEmoji[] } | null
  community: { serversJoined: number | null; slashCommands: number | null; messagesEdited: number | null; serversNow: number | null }
}

export interface PrivateCounters {
  notificationClicks: number | null; appCrashes: number | null; logins: number | null; captchas: number | null
  emailsOpened: number | null; nitroUpsells: number | null; messagesReported: number | null
}

export interface MoneyTotal { currency: string; amount: number; count: number }   // amount in major units

export interface AdTrait { label: string; values: string[] }

export interface PrivateInsights {
  years: Record<number, { spend: MoneyTotal[]; counters: PrivateCounters | null }>
  allTime: { spend: MoneyTotal[]; counters: PrivateCounters | null }
  ageSignals: { estimatedAgeGroup?: string; inferredAgeGroup?: string; predictedAge?: string } | null
  adTraits: AdTrait[] | null
  account: { friends: number; blocked: number; connections: { type: string; count: number }[] } | null
}

export interface PeriodStats {
  year: number
  profile: Profile
  messageCount: number
  wordCount: number
  characterCount: number
  attachmentCount: number
  emojiCount: number
  activeDays: number
  longestStreak: number
  dmRatio: number
  nightRatio: number
  emojiPerMessage: number
  attachmentRatio: number
  attachmentMessageRatio: number
  averageWords: number
  uniqueServers: number
  uniqueConversations: number
  hourly: number[]
  weekdays: number[]
  monthly: number[]
  /** Days with at least one message, ascending; dates are local `YYYY-MM-DD`. */
  daily: { date: string; count: number }[]
  busiestDay: BusiestDay | null
  busiestMonth: BusiestMonth | null
  topConversations: RankedItem[]
  topServers: RankedItem[]
  topEmojis: RankedEmoji[]
  habits: HabitStats
  moments: MomentStats
  people: PeopleStats
  activity: ActivityStats | null
}

export interface AnalysisResult {
  profile: Profile
  years: Record<number, PeriodStats>
  yearOptions: number[]
  warnings: string[]
  source: 'demo' | 'package'
  activityStream: 'analytics' | 'reporting' | null
  privateInsights: PrivateInsights
}

export interface Achievement {
  id: string
  title: string
  description: string
  progress: number
  target: number
  unlocked: boolean
}

export type ArchetypeId =
  | 'night-owl'
  | 'lorekeeper'
  | 'streak-scout'
  | 'emoji-alchemist'
  | 'media-mage'
  | 'dm-diplomat'
  | 'signal-hopper'
  | 'voice-goblin'
  | 'reaction-machine'
  | 'lurker'
  | 'balanced-echo'

export interface ArchetypeResult {
  id: ArchetypeId
  title: string
  subtitle: string
  description: string
  level: number
  rarity: number
  explainers: string[]
  achievements: Achievement[]
}

export type CardFormat = 'story' | 'portrait' | 'square'
export type CardTemplateId = 'portrait' | 'frequency' | 'orbit' | 'report' | 'on-air' | 'crew'

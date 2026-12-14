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
  busiestDay: BusiestDay | null
  busiestMonth: BusiestMonth | null
  topConversations: RankedItem[]
  topServers: RankedItem[]
  topEmojis: RankedEmoji[]
}

export interface AnalysisResult {
  profile: Profile
  years: Record<number, PeriodStats>
  yearOptions: number[]
  warnings: string[]
  source: 'demo' | 'package'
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
export type CardTemplateId = 'portrait' | 'frequency' | 'orbit' | 'report'

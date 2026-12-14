import type { Achievement, ArchetypeId, ArchetypeResult, PeriodStats } from './rewind'

const percent = (value: number) => `${Math.round(value * 100)}%`

const personalities: Record<ArchetypeId, Pick<ArchetypeResult, 'title' | 'subtitle' | 'description'>> = {
  'night-owl': { title: 'Night Owl', subtitle: 'The after-hours signal', description: 'Your strongest waves arrive when every other channel has gone quiet.' },
  lorekeeper: { title: 'Chronicler', subtitle: 'Keeper of the lore', description: 'You do more than react. You build ideas, context and entire stories.' },
  'streak-scout': { title: 'Streak Scout', subtitle: 'Always on frequency', description: 'Your activity has a rhythm, and you stay on the air without long interruptions.' },
  'emoji-alchemist': { title: 'Emoji Alchemist', subtitle: 'A reaction says it all', description: 'Where others write paragraphs, you find exactly the right symbol.' },
  'media-mage': { title: 'Media Mage', subtitle: 'Proof in the attachment', description: 'Screenshots and files are your second keyboard.' },
  'dm-diplomat': { title: 'DM Diplomat', subtitle: 'Closer frequencies', description: 'Your strongest signals travel through direct and group conversations.' },
  'signal-hopper': { title: 'Signal Hopper', subtitle: 'Community nomad', description: 'Your year could not fit inside just one server.' },
  'balanced-echo': { title: 'Balanced Echo', subtitle: 'Your own frequency', description: 'You mix places, timing and ways of communicating without one dominant pattern.' },
}

function achievements(stats: PeriodStats): Achievement[] {
  const definitions = [
    { id: 'first-signal', title: 'First signal', description: 'Send your first message.', progress: stats.messageCount, target: 1 },
    { id: 'regular', title: 'Home frequency', description: 'Be active for 30 days.', progress: stats.activeDays, target: 30 },
    { id: 'centurion', title: 'Triple digits', description: 'Send 100 messages.', progress: stats.messageCount, target: 100 },
    { id: 'marathon', title: 'A week on air', description: 'Keep a seven-day streak.', progress: stats.longestStreak, target: 7 },
    { id: 'wordsmith', title: 'Wordsmith', description: 'Write 10,000 words.', progress: stats.wordCount, target: 10_000 },
    { id: 'night-shift', title: 'Night shift', description: 'Send half your messages between 22:00 and 06:00.', progress: Math.round(stats.nightRatio * 100), target: 50 },
  ]
  return definitions.map((item) => ({ ...item, unlocked: stats.messageCount > 0 && item.progress >= item.target }))
}

export function deriveArchetype(stats: PeriodStats): ArchetypeResult {
  let id: ArchetypeId = 'balanced-echo'
  let explainers: string[] = []
  if (stats.nightRatio >= 0.55) {
    id = 'night-owl'
    explainers = [`${percent(stats.nightRatio)} of messages between 22:00 and 06:00`, `longest streak: ${stats.longestStreak} days`]
  } else if (stats.averageWords >= 16) {
    id = 'lorekeeper'
    explainers = [`${stats.averageWords.toFixed(1)} words per message on average`, `${stats.wordCount.toLocaleString('en-GB')} words overall`]
  } else if (stats.longestStreak >= 21) {
    id = 'streak-scout'
    explainers = [`longest streak: ${stats.longestStreak} days`, `${stats.activeDays} active days`]
  } else if (stats.emojiPerMessage >= 0.45) {
    id = 'emoji-alchemist'
    explainers = [`${stats.emojiPerMessage.toFixed(2)} emoji per message`, `${stats.emojiCount} emoji overall`]
  } else if (stats.attachmentMessageRatio >= 0.25) {
    id = 'media-mage'
    explainers = [`attachment in ${percent(stats.attachmentMessageRatio)} of messages`, `${stats.attachmentCount} attachments overall`]
  } else if (stats.dmRatio >= 0.6) {
    id = 'dm-diplomat'
    explainers = [`${percent(stats.dmRatio)} of messages in direct conversations`, `${stats.uniqueConversations} active conversations`]
  } else if (stats.uniqueServers >= 5) {
    id = 'signal-hopper'
    explainers = [`${stats.uniqueServers} active servers`, `${percent(stats.dmRatio)} of messages in direct/group conversations`]
  } else {
    explainers = [`${percent(stats.nightRatio)} late-night activity`, `${stats.uniqueConversations} active conversations`]
  }

  return {
    id,
    ...personalities[id],
    level: Math.min(50, Math.max(1, Math.floor(Math.log10(stats.messageCount + 1) * 12))),
    rarity: Math.min(99, Math.max(1, Math.round(20 + Math.log10(stats.messageCount + 1) * 20 + stats.longestStreak / 10))),
    explainers,
    achievements: achievements(stats),
  }
}

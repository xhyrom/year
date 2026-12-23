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
  'voice-goblin': { title: 'Voice Goblin', subtitle: 'Lives on air', description: 'Your year sounded louder than it read.' },
  'reaction-machine': { title: 'Reaction Machine', subtitle: 'One tap, full sentence', description: 'You answer with reactions faster than anyone can type.' },
  lurker: { title: 'Lurker', subtitle: 'Always watching the feed', description: 'You open Discord constantly and speak when it counts.' },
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
  const base = definitions.map((item) => ({ ...item, unlocked: stats.messageCount > 0 && item.progress >= item.target }))

  const voice = stats.activity?.voice ?? null
  const reactions = stats.activity?.reactions ?? null
  const { longestSilence, peakHour } = stats.moments
  const extra: Omit<Achievement, 'unlocked'>[] = []
  if (voice) {
    extra.push({ id: 'on-air', title: 'On air', description: 'Spend 24 hours in voice.', progress: Math.floor(voice.minutes), target: 1440 })
    if (voice.longest) extra.push({ id: 'marathon-call', title: 'Marathon call', description: 'Stay in one call for 3 hours.', progress: Math.floor(voice.longest.minutes), target: 180 })
  }
  if (reactions) extra.push({ id: 'reactor', title: 'Reactor', description: 'Leave 500 reactions.', progress: reactions.count, target: 500 })
  if (longestSilence) extra.push({ id: 'comeback', title: 'Comeback', description: 'Return after 14 quiet days.', progress: longestSilence.days, target: 14 })
  if (peakHour) extra.push({ id: 'rush-hour', title: 'Rush hour', description: 'Send 60 messages in one hour.', progress: peakHour.count, target: 60 })
  return [...base, ...extra.map((item) => ({ ...item, unlocked: item.progress >= item.target && item.progress > 0 }))]
}

const countLabel = (value: number, noun: string) => `${value.toLocaleString('en-GB')} ${noun}`

export function deriveArchetype(stats: PeriodStats): ArchetypeResult {
  let id: ArchetypeId = 'balanced-echo'
  let explainers: string[] = []
  const voice = stats.activity?.voice ?? null
  const reactions = stats.activity?.reactions ?? null
  const opens = stats.activity?.app.opens ?? null
  if (voice && voice.minutes >= 3000 && voice.minutes >= 2 * stats.messageCount) {
    id = 'voice-goblin'
    explainers = [`${countLabel(Math.round(voice.minutes / 60), 'hours')} in voice`, `${countLabel(voice.days, 'days')} with calls`]
  } else if (reactions && reactions.count >= 200 && reactions.count >= stats.messageCount) {
    id = 'reaction-machine'
    explainers = [countLabel(reactions.count, 'reactions'), `${countLabel(stats.messageCount, 'messages')} written`]
  } else if (opens !== null && opens >= 300 && stats.messageCount / opens < 0.5) {
    id = 'lurker'
    explainers = [countLabel(opens, 'app opens'), `${countLabel(stats.messageCount, 'messages')} written`]
  } else if (stats.nightRatio >= 0.55) {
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

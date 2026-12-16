import type { CardFormat, CardTemplateId, MomentPlace, PeriodStats, RankedEmoji } from '../domain/rewind'
import type { MascotConfig } from '../domain/mascot'

export type StudioPalette = 'cobalt' | 'paper' | 'butter' | 'coral'

export interface CardOptions {
  template: CardTemplateId
  format: CardFormat
  palette: StudioPalette
  showNames: boolean
  avatar: MascotConfig
}

export const CARD_DIMENSIONS: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
}

export const CARD_PALETTES: Record<StudioPalette, { background: string; foreground: string; accent: string; secondary: string; ink: string }> = {
  cobalt: { background: '#4646D8', foreground: '#E4EDF2', accent: '#F2D76E', secondary: '#FF826E', ink: '#14213D' },
  paper: { background: '#E4EDF2', foreground: '#14213D', accent: '#FF826E', secondary: '#4646D8', ink: '#14213D' },
  butter: { background: '#F2D76E', foreground: '#14213D', accent: '#4646D8', secondary: '#FF826E', ink: '#14213D' },
  coral: { background: '#FF826E', foreground: '#14213D', accent: '#F2D76E', secondary: '#4646D8', ink: '#14213D' },
}

export function cardFileName(template: CardTemplateId, format: CardFormat, year: number): string {
  return `rewind-${year}-${template}-${format}.png`
}

/** Compositions that have something true to show for this year, in picker order. */
export function availableTemplates(stats: PeriodStats): CardTemplateId[] {
  const templates: CardTemplateId[] = ['portrait', 'frequency', 'orbit', 'report']
  if ((stats.activity?.voice?.minutes ?? 0) > 0) templates.push('on-air')
  if (stats.people.sidekick || stats.people.crews.length > 0) templates.push('crew')
  return templates
}

const neutralEmoji = (item: RankedEmoji, index: number): RankedEmoji => item.custom ? { ...item, label: `custom ${index + 1}`, value: `custom-${index}` } : item
const somewhere = (moment: MomentPlace | null): MomentPlace | null => moment && { ...moment, placeId: 'somewhere', placeLabel: 'Somewhere' }

export function presentableStats(stats: PeriodStats, showNames: boolean): PeriodStats {
  if (showNames) return stats
  return {
    ...stats,
    profile: { ...stats.profile, username: 'you', displayName: 'You' },
    topServers: stats.topServers.map((item, index) => ({ ...item, id: `server-${index}`, label: `Server ${index + 1}` })),
    topConversations: stats.topConversations.map((item, index) => ({
      ...item,
      id: `conversation-${index}`,
      guildName: undefined,
      label: item.kind === 'dm' ? `Contact ${index + 1}` : item.kind === 'group' ? `Group ${index + 1}` : item.kind === 'guild' ? `Channel ${index + 1}` : `Conversation ${index + 1}`,
    })),
    topEmojis: stats.topEmojis.map(neutralEmoji),
    habits: {
      ...stats.habits,
      mostMentioned: stats.habits.mostMentioned && { ...stats.habits.mostMentioned, id: 'someone', label: 'Someone' },
    },
    moments: { ...stats.moments, firstMessage: somewhere(stats.moments.firstMessage), lastMessage: somewhere(stats.moments.lastMessage) },
    people: {
      ...stats.people,
      sidekick: stats.people.sidekick && { ...stats.people.sidekick, id: 'sidekick', label: 'Your sidekick' },
      crews: stats.people.crews.map((crew, index) => ({
        ...crew,
        id: `crew-${index}`,
        label: `Crew ${index + 1}`,
        members: crew.members.map((_, member) => `Member ${member + 1}`),
        topMention: crew.topMention === null ? null : 'Member',
      })),
    },
    activity: stats.activity && {
      ...stats.activity,
      voice: stats.activity.voice && {
        ...stats.activity.voice,
        topPlaces: stats.activity.voice.topPlaces.map((place, index) => ({ ...place, id: `place-${index}`, label: `Place ${index + 1}`, guildName: undefined })),
      },
      reactions: stats.activity.reactions && { ...stats.activity.reactions, top: stats.activity.reactions.top.map(neutralEmoji) },
    },
  }
}

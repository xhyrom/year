import type { ActivityStats, PeriodStats } from '../../domain/rewind'

export type SectionId = 'opening' | 'volume' | 'places' | 'people' | 'rhythm' | 'on-air' | 'habits' | 'moments' | 'emoji' | 'screen-time' | 'achievements' | 'archetype'

export interface ReportSection { id: SectionId; index: string; title: string; note?: string }

const sections: { id: SectionId; title: string; shown: (stats: PeriodStats) => boolean }[] = [
  { id: 'opening', title: 'Your year on air', shown: () => true },
  { id: 'volume', title: 'Volume', shown: hasMessages },
  { id: 'places', title: 'Places', shown: hasMessages },
  { id: 'people', title: 'Your people', shown: hasPeople },
  { id: 'rhythm', title: 'Rhythm', shown: hasMessages },
  { id: 'on-air', title: 'On air', shown: (stats) => hasVoice(stats.activity) },
  { id: 'habits', title: 'Habits', shown: hasMessages },
  { id: 'moments', title: 'Moments', shown: hasMessages },
  { id: 'emoji', title: 'Emoji & reactions', shown: hasMessages },
  { id: 'screen-time', title: 'Screen time', shown: (stats) => hasScreenTime(stats.activity) },
  { id: 'achievements', title: 'Achievements', shown: () => true },
  { id: 'archetype', title: 'Archetype', shown: () => true },
]

function hasMessages(stats: PeriodStats): boolean {
  return stats.messageCount > 0
}

function hasPeople(stats: PeriodStats): boolean {
  const { sidekick, crews, split } = stats.people
  return sidekick !== null || crews.length > 0 || split.dms + split.groups > 0
}

export function hasVoice(activity: ActivityStats | null): activity is ActivityStats & { voice: NonNullable<ActivityStats['voice']> } {
  return Boolean(activity?.voice && activity.voice.minutes > 0)
}

function positive(value: number | null | undefined): boolean {
  return typeof value === 'number' && value > 0
}

export function hasScreenTime(activity: ActivityStats | null): boolean {
  if (!activity) return false
  const { app, community } = activity
  const devices = app.devices ? app.devices.desktop + app.devices.mobile + app.devices.other : 0
  return positive(app.opens) || positive(app.sessionMinutes) || devices > 0 || Object.values(community).some(positive)
}

/** The report sections for a year, in spec order, numbered after dropping the ones that have no data. */
export function reportSections(stats: PeriodStats): ReportSection[] {
  return sections
    .filter((section) => section.shown(stats))
    .map(({ id, title }, position) => ({ id, index: String(position + 1).padStart(2, '0'), title }))
}

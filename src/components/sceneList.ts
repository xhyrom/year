import type { ActivityStats, PeriodStats } from '../domain/rewind'

export type SceneId = 'opening' | 'volume' | 'places' | 'people' | 'rhythm' | 'on-air' | 'habits' | 'moments' | 'emoji' | 'screen-time' | 'achievements' | 'archetype'

export interface SceneEntry { id: SceneId; title: string }

const scenes: { id: SceneId; title: string; shown: (stats: PeriodStats) => boolean }[] = [
  { id: 'opening', title: 'Opening', shown: () => true },
  { id: 'volume', title: 'Volume', shown: hasMessages },
  { id: 'places', title: 'Places', shown: hasMessages },
  { id: 'people', title: 'Your people', shown: hasPeople },
  { id: 'rhythm', title: 'Rhythm', shown: hasMessages },
  { id: 'on-air', title: 'On air', shown: (stats) => hasVoice(stats.activity) },
  { id: 'habits', title: 'Habits', shown: hasMessages },
  { id: 'moments', title: 'Moments', shown: hasMessages },
  { id: 'emoji', title: 'Emoji', shown: hasMessages },
  { id: 'screen-time', title: 'Screen time', shown: (stats) => hasScreenTime(stats.activity) },
  { id: 'achievements', title: 'Achievements', shown: () => true },
  { id: 'archetype', title: 'Archetype', shown: () => true },
]

function hasMessages(stats: PeriodStats): boolean {
  return stats.messageCount > 0
}

function hasPeople(stats: PeriodStats): boolean {
  const { sidekick, crews, split } = stats.people
  return hasMessages(stats) && (sidekick !== null || crews.length > 0 || split.dms > 0 || split.groups > 0)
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

/** The recap scenes for a year, in spec order, without the ones that have no data. */
export function sceneList(stats: PeriodStats): SceneEntry[] {
  return scenes.filter((scene) => scene.shown(stats)).map(({ id, title }) => ({ id, title }))
}

import type { PeriodStats } from '../domain/rewind'
import { reportSections } from './report/sections'
import type { SectionId } from './report/sections'

export { hasScreenTime, hasVoice } from './report/sections'

export type SceneId = SectionId

export interface SceneEntry { id: SceneId; title: string }

const titles: Record<SceneId, string> = {
  opening: 'Opening', volume: 'Volume', places: 'Places', people: 'Your people', rhythm: 'Rhythm', 'on-air': 'On air',
  habits: 'Habits', moments: 'Moments', emoji: 'Emoji', 'screen-time': 'Screen time', achievements: 'Achievements', archetype: 'Archetype',
}

/** The recap scenes for a year, in spec order, without the ones that have no data. */
export function sceneList(stats: PeriodStats): SceneEntry[] {
  return reportSections(stats).map(({ id }) => ({ id, title: titles[id] }))
}

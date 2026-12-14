import { describe, expect, it } from 'vitest'
import { createDemoAnalysis } from '../domain/demo'
import type { PeriodStats } from '../domain/rewind'
import { emptyActivity, fixtureActivity } from '../test/recapFixtures'
import { sceneList } from './sceneList'

const base = createDemoAnalysis().years[2025]

const full: PeriodStats = { ...base, activity: fixtureActivity }
const ids = (stats: PeriodStats) => sceneList(stats).map((scene) => scene.id)

describe('sceneList', () => {
  it('lists all twelve scenes in the spec order for a full year', () => {
    expect(ids(full)).toEqual(['opening', 'volume', 'places', 'people', 'rhythm', 'on-air', 'habits', 'moments', 'emoji', 'screen-time', 'achievements', 'archetype'])
    expect(sceneList(full).map((scene) => scene.title)).toEqual(['Opening', 'Volume', 'Places', 'Your people', 'Rhythm', 'On air', 'Habits', 'Moments', 'Emoji', 'Screen time', 'Achievements', 'Archetype'])
  })

  it('drops message scenes for a year with activity but no messages', () => {
    expect(ids({ ...full, messageCount: 0 })).toEqual(['opening', 'on-air', 'screen-time', 'achievements', 'archetype'])
  })

  it('drops activity scenes without activity', () => {
    const result = ids({ ...full, activity: null })
    expect(result).not.toContain('on-air')
    expect(result).not.toContain('screen-time')
  })

  it('drops the people scene without DM or group messages and without a sidekick', () => {
    const people = { sidekick: null, crews: [], split: { servers: 1, dms: 0, groups: 0 } }
    expect(ids({ ...full, people })).not.toContain('people')
  })

  it('keeps opening, achievements and archetype when activity holds only unknown or zero parts', () => {
    expect(ids({ ...full, messageCount: 0, activity: emptyActivity })).toEqual(['opening', 'achievements', 'archetype'])
  })
})

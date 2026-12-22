import { describe, expect, it } from 'vitest'
import { createDemoAnalysis } from '../../domain/demo'
import type { PeriodStats } from '../../domain/rewind'
import { aggregateMessages } from '../../domain/statistics'
import { emptyActivity, fixtureActivity, noPeople, voiceOnlyPeople } from '../../test/recapFixtures'
import { reportSections } from './sections'

const demo = createDemoAnalysis()
const full: PeriodStats = { ...demo.years[2025], activity: fixtureActivity }
const empty = aggregateMessages([], new Map(), demo.profile, 2025)
const ids = (stats: PeriodStats) => reportSections(stats).map((section) => section.id)

describe('reportSections', () => {
  it('lists all twelve sections with numbered spec titles', () => {
    expect(reportSections(full).map(({ id, index, title }) => [id, index, title])).toEqual([
      ['opening', '01', 'Your year on air'],
      ['volume', '02', 'Volume'],
      ['places', '03', 'Places'],
      ['people', '04', 'Your people'],
      ['rhythm', '05', 'Rhythm'],
      ['on-air', '06', 'On air'],
      ['habits', '07', 'Habits'],
      ['moments', '08', 'Moments'],
      ['emoji', '09', 'Emoji & reactions'],
      ['screen-time', '10', 'Screen time'],
      ['achievements', '11', 'Achievements'],
      ['archetype', '12', 'Archetype'],
    ])
  })

  it('drops activity sections and renumbers when there is no activity', () => {
    const sections = reportSections({ ...full, activity: null })
    expect(sections.map((section) => section.id)).not.toContain('on-air')
    expect(sections.map((section) => section.id)).not.toContain('screen-time')
    expect(sections.map((section) => section.index)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'])
  })

  it('keeps only activity and closing sections for a year without messages', () => {
    expect(ids({ ...empty, activity: fixtureActivity })).toEqual(['opening', 'on-air', 'screen-time', 'achievements', 'archetype'])
  })

  it('keeps opening, achievements and archetype for an empty year', () => {
    expect(reportSections(empty).map(({ id, index }) => [id, index])).toEqual([['opening', '01'], ['achievements', '02'], ['archetype', '03']])
  })

  it('drops people without DM or group messages and without a sidekick', () => {
    expect(ids({ ...full, people: { ...noPeople, split: { servers: 1, dms: 0, groups: 0 } } })).not.toContain('people')
  })

  it('keeps people for a sidekick known only from calls in a year without messages', () => {
    expect(ids({ ...full, messageCount: 0, people: voiceOnlyPeople })).toEqual(['opening', 'people', 'on-air', 'screen-time', 'achievements', 'archetype'])
  })

  it('drops activity sections when activity holds only unknown parts', () => {
    expect(ids({ ...full, messageCount: 0, people: noPeople, activity: emptyActivity })).toEqual(['opening', 'achievements', 'archetype'])
  })
})

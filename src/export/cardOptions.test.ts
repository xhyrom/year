import { describe, expect, it } from 'vitest'
import { createDemoAnalysis } from '../domain/demo'
import type { PeriodStats } from '../domain/rewind'
import { distinctiveNames, distinctivePeople, emptyActivity, fixtureActivity, noPeople } from '../test/recapFixtures'
import { CARD_DIMENSIONS, CARD_PALETTES, availableTemplates, cardFileName, presentableStats } from './cardOptions'

const base = createDemoAnalysis().years[2025]
const named: PeriodStats = {
  ...base,
  activity: fixtureActivity,
  people: distinctivePeople,
  habits: { ...base.habits, mostMentioned: { id: 'zeph-id', label: 'Zephyrine', count: 9 } },
}

 describe('Card options and privacy', () => {
  it('uses exact social PNG dimensions', () => {
    expect(CARD_DIMENSIONS).toEqual({ story: { width: 1080, height: 1920 }, portrait: { width: 1080, height: 1350 }, square: { width: 1080, height: 1080 } })
  })

  it('prints on paper, ink, red or amber stock', () => {
    expect(CARD_PALETTES).toEqual({
      paper: { background: '#fbfbf7', foreground: '#141414', accent: '#c8102e', secondary: '#a85a00', ink: '#141414' },
      ink: { background: '#141414', foreground: '#fbfbf7', accent: '#f5bfc6', secondary: '#fbefdc', ink: '#fbfbf7' },
      red: { background: '#c8102e', foreground: '#fbfbf7', accent: '#fbfbf7', secondary: '#f5bfc6', ink: '#141414' },
      amber: { background: '#fbefdc', foreground: '#141414', accent: '#c8102e', secondary: '#a85a00', ink: '#141414' },
    })
  })

  it('creates deterministic safe filenames without accented or private profile text', () => {
    expect(cardFileName('portrait', 'story', 2025)).toBe('rewind-2025-portrait-story.png')
    expect(cardFileName('orbit', 'square', 2024)).toBe('rewind-2024-orbit-square.png')
  })

  it('redacts every server, channel and profile label without mutating source stats', () => {
    const stats = createDemoAnalysis().years[2025]
    const privateStats = presentableStats(stats, false)
    expect(privateStats.profile.displayName).toBe('You')
    expect(privateStats.topServers[0].label).toMatch(/^Server \d+$/)
    expect(privateStats.topConversations.every((item) => !item.label.includes('Night') && !item.label.includes('Mima') && !item.label.includes('#'))).toBe(true)
    expect(JSON.stringify(privateStats)).not.toContain('Side Quest')
    expect(JSON.stringify(privateStats)).not.toContain('signal_seeker')
    expect(stats.profile.displayName).toBe('Alex')
    expect(stats.topServers[0].label).toBe('Night FM')
  })

  it('preserves accurate labels only when names are explicitly enabled', () => {
    const stats = createDemoAnalysis().years[2025]
    expect(presentableStats(stats, true)).toBe(stats)
  })

  it('anonymises the sidekick, crews, members, voice places and moment places', () => {
    const safe = presentableStats(named, false)
    expect(safe.people.sidekick).toMatchObject({ id: 'sidekick', label: 'Your sidekick', dmMessages: 120, dmVoiceMinutes: 300, mentions: 9 })
    expect(safe.habits.mostMentioned).toMatchObject({ label: 'Someone', count: 9 })
    expect(safe.people.crews.map((crew) => crew.label)).toEqual(['Crew 1', 'Crew 2'])
    expect(safe.people.crews.map((crew) => crew.id)).toEqual(['crew-0', 'crew-1'])
    expect(safe.people.crews[0].members).toEqual(['Member 1', 'Member 2', 'Member 3'])
    expect(safe.people.crews[0].topMention).toBe('Member')
    expect(safe.people.crews[1].topMention).toBeNull()
    expect(safe.activity?.voice?.topPlaces.map((place) => [place.id, place.label, place.guildName])).toEqual([['place-0', 'Place 1', undefined], ['place-1', 'Place 2', undefined]])
    expect(safe.activity?.voice?.minutes).toBe(7690)
    expect(safe.moments.firstMessage?.placeLabel).toBe('Somewhere')
    expect(safe.moments.lastMessage?.placeLabel).toBe('Somewhere')
    const json = JSON.stringify(safe)
    for (const name of [...distinctiveNames, 'zeph-id', 'crew-real-a', 'crew-real-b']) expect(json).not.toContain(name)
    expect(named.people.sidekick?.label).toBe('Zephyrine')
  })

  it('neutralises custom reaction emoji names', () => {
    const reactions = { count: 5, top: [{ value: 'party_zephyrine', label: 'party_zephyrine', count: 5, custom: true }] }
    const safe = presentableStats({ ...named, activity: { ...fixtureActivity, reactions } }, false)
    expect(safe.activity?.reactions?.top).toEqual([{ value: 'custom-0', label: 'custom 1', count: 5, custom: true }])
  })

  it('keeps unknown voice and an empty year intact when anonymising', () => {
    const safe = presentableStats({ ...named, activity: null, people: noPeople, moments: { ...named.moments, firstMessage: null, lastMessage: null } }, false)
    expect(safe.activity).toBeNull()
    expect(safe.people.sidekick).toBeNull()
    expect(safe.moments.firstMessage).toBeNull()
  })

  it('offers on air only with voice minutes and crew only with a sidekick or a crew, in a stable order', () => {
    expect(availableTemplates(named)).toEqual(['portrait', 'frequency', 'orbit', 'report', 'on-air', 'crew'])
    expect(availableTemplates({ ...named, activity: emptyActivity, people: noPeople })).toEqual(['portrait', 'frequency', 'orbit', 'report'])
    expect(availableTemplates({ ...named, activity: null })).toEqual(['portrait', 'frequency', 'orbit', 'report', 'crew'])
    expect(availableTemplates({ ...named, activity: { ...fixtureActivity, voice: { ...fixtureActivity.voice!, minutes: 0 } } })).not.toContain('on-air')
    expect(availableTemplates({ ...named, people: { ...noPeople, crews: named.people.crews } })).toContain('crew')
    expect(availableTemplates({ ...named, people: { ...noPeople, sidekick: named.people.sidekick } })).toContain('crew')
  })
})

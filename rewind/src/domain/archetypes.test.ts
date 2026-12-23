import { describe, expect, it } from 'vitest'
import { deriveArchetype } from './archetypes'
import { aggregateMessages } from './statistics'
import type { PeriodStats } from './rewind'

const empty = aggregateMessages([], new Map(), { id: 'me', username: 'tester', displayName: 'Tester' }, 2025)
const stats = (changes: Partial<PeriodStats>): PeriodStats => ({ ...empty, messageCount: 100, activeDays: 10, ...changes })

describe('deriveArchetype', () => {
  it.each([
    [{ nightRatio: 0.8 }, 'night-owl'],
    [{ nightRatio: 0.1, averageWords: 25 }, 'lorekeeper'],
    [{ nightRatio: 0.1, longestStreak: 35 }, 'streak-scout'],
    [{ nightRatio: 0.1, emojiPerMessage: 0.7 }, 'emoji-alchemist'],
    [{ nightRatio: 0.1, attachmentMessageRatio: 0.5 }, 'media-mage'],
    [{ nightRatio: 0.1, dmRatio: 0.85 }, 'dm-diplomat'],
    [{ nightRatio: 0.1, uniqueServers: 9 }, 'signal-hopper'],
    [{ nightRatio: 0.1 }, 'balanced-echo'],
  ] as const)('derives the expected measured archetype branch', (changes, id) => {
    expect(deriveArchetype(stats(changes)).id).toBe(id)
  })

  it('is deterministic, bounds level and explains the measured result', () => {
    const input = stats({ nightRatio: 0.75, longestStreak: 12 })
    const first = deriveArchetype(input)
    expect(deriveArchetype(input)).toEqual(first)
    expect(first.level).toBeGreaterThanOrEqual(1)
    expect(first.level).toBeLessThanOrEqual(50)
    expect(first.rarity).toBeGreaterThanOrEqual(1)
    expect(first.rarity).toBeLessThanOrEqual(99)
    expect(first.explainers.length).toBeGreaterThan(0)
    expect(first.explainers.join(' ')).toContain('%')
  })

  describe('activity archetypes', () => {
    const voice = (minutes: number, longest: number | null = null) => ({
      minutes, days: 10, longest: longest === null ? null : { minutes: longest, date: '2025-03-01' }, nightShare: 0, topPlaces: [],
    })
    const activity = (changes: Partial<NonNullable<PeriodStats['activity']>>): PeriodStats['activity'] => ({
      voice: null,
      app: { opens: null, busiestOpenHour: null, sessionMinutes: null, devices: null },
      reactions: null,
      community: { serversJoined: null, slashCommands: null, messagesEdited: null, serversNow: null },
      ...changes,
    })
    const app = (opens: number | null) => ({ opens, busiestOpenHour: null, sessionMinutes: null, devices: null })
    const base = { nightRatio: 0.1, messageCount: 100 }

    it('derives voice-goblin before every other rule', () => {
      const result = deriveArchetype(stats({ ...base, nightRatio: 0.9, activity: activity({ voice: voice(3120.5) }) }))
      expect(result).toMatchObject({ id: 'voice-goblin', title: 'Voice Goblin', subtitle: 'Lives on air', description: 'Your year sounded louder than it read.' })
      expect(result.explainers).toContain('52 hours in voice')
    })

    it('needs voice to be at least twice the messages', () => {
      expect(deriveArchetype(stats({ ...base, messageCount: 2000, activity: activity({ voice: voice(3000) }) })).id).toBe('balanced-echo')
      expect(deriveArchetype(stats({ ...base, messageCount: 1500, activity: activity({ voice: voice(3000) }) })).id).toBe('voice-goblin')
      expect(deriveArchetype(stats({ ...base, activity: activity({ voice: voice(2999) }) })).id).toBe('balanced-echo')
    })

    it('derives reaction-machine and lists the count', () => {
      const result = deriveArchetype(stats({ ...base, activity: activity({ reactions: { count: 1204, top: [] } }) }))
      expect(result).toMatchObject({ id: 'reaction-machine', title: 'Reaction Machine', subtitle: 'One tap, full sentence', description: 'You answer with reactions faster than anyone can type.' })
      expect(result.explainers).toContain('1,204 reactions')
      expect(deriveArchetype(stats({ ...base, activity: activity({ reactions: { count: 199, top: [] } }) })).id).toBe('balanced-echo')
      expect(deriveArchetype(stats({ ...base, messageCount: 1205, activity: activity({ reactions: { count: 1204, top: [] } }) })).id).toBe('balanced-echo')
    })

    it('derives lurker when opens dominate messages', () => {
      const result = deriveArchetype(stats({ ...base, activity: activity({ app: app(3100) }) }))
      expect(result).toMatchObject({ id: 'lurker', title: 'Lurker', subtitle: 'Always watching the feed', description: 'You open Discord constantly and speak when it counts.' })
      expect(result.explainers).toContain('3,100 app opens')
      expect(deriveArchetype(stats({ ...base, activity: activity({ app: app(299) }) })).id).toBe('balanced-echo')
      expect(deriveArchetype(stats({ ...base, messageCount: 150, activity: activity({ app: app(300) }) })).id).toBe('balanced-echo')
    })

    it('skips rules whose stat is null and keeps the order voice, reaction, lurker', () => {
      expect(deriveArchetype(stats({ ...base, activity: null })).id).toBe('balanced-echo')
      expect(deriveArchetype(stats({ ...base, activity: activity({}) })).id).toBe('balanced-echo')
      const all = activity({ voice: voice(5000), reactions: { count: 900, top: [] }, app: app(900) })
      expect(deriveArchetype(stats({ ...base, activity: all })).id).toBe('voice-goblin')
      const noVoice = activity({ reactions: { count: 900, top: [] }, app: app(900) })
      expect(deriveArchetype(stats({ ...base, activity: noVoice })).id).toBe('reaction-machine')
    })

    it('adds new achievements only when their stat is known', () => {
      const ids = (value: PeriodStats) => deriveArchetype(value).achievements.map((item) => item.id)
      for (const id of ['on-air', 'marathon-call', 'reactor', 'comeback', 'rush-hour']) expect(ids(stats({ activity: null }))).not.toContain(id)
      const known = deriveArchetype(stats({
        activity: activity({ voice: voice(1500.9, 200.7), reactions: { count: 500, top: [] } }),
        moments: { ...empty.moments, longestSilence: { days: 13, lastActive: '2025-01-01', comeback: '2025-01-14' }, peakHour: { date: '2025-02-02', hour: 20, count: 60 } },
      })).achievements
      const find = (id: string) => known.find((item) => item.id === id)
      expect(find('on-air')).toMatchObject({ progress: 1500, target: 1440, unlocked: true })
      expect(find('marathon-call')).toMatchObject({ progress: 200, target: 180, unlocked: true })
      expect(find('reactor')).toMatchObject({ progress: 500, target: 500, unlocked: true })
      expect(find('comeback')).toMatchObject({ progress: 13, target: 14, unlocked: false })
      expect(find('rush-hour')).toMatchObject({ progress: 60, target: 60, unlocked: true })
    })

    it('does not unlock on zero progress and handles zero messages', () => {
      const zero = deriveArchetype({ ...empty, activity: activity({ voice: voice(0), reactions: { count: 0, top: [] } }) })
      expect(zero.achievements.find((item) => item.id === 'on-air')?.unlocked).toBe(false)
      const onlyActivity = deriveArchetype({ ...empty, messageCount: 0, activity: activity({ voice: voice(4000, 240), app: app(500) }) })
      expect(onlyActivity.id).toBe('voice-goblin')
      expect(onlyActivity.level).toBe(1)
      expect(onlyActivity.achievements.find((item) => item.id === 'marathon-call')?.unlocked).toBe(true)
    })
  })

  it('reports achievement progress and never unlocks goals on empty data', () => {
    const zero = deriveArchetype(empty)
    expect(zero.achievements.every((achievement) => !achievement.unlocked)).toBe(true)
    const regular = deriveArchetype(stats({ activeDays: 30, messageCount: 120, longestStreak: 7 }))
    expect(regular.achievements.find((item) => item.id === 'regular')?.unlocked).toBe(true)
    expect(regular.achievements.find((item) => item.id === 'centurion')).toMatchObject({ progress: 120, target: 100, unlocked: true })
  })
})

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

  it('reports achievement progress and never unlocks goals on empty data', () => {
    const zero = deriveArchetype(empty)
    expect(zero.achievements.every((achievement) => !achievement.unlocked)).toBe(true)
    const regular = deriveArchetype(stats({ activeDays: 30, messageCount: 120, longestStreak: 7 }))
    expect(regular.achievements.find((item) => item.id === 'regular')?.unlocked).toBe(true)
    expect(regular.achievements.find((item) => item.id === 'centurion')).toMatchObject({ progress: 120, target: 100, unlocked: true })
  })
})

import { describe, expect, it } from 'vitest'
import { nightMinutes, pairAppSessions, pairVoiceSessions, unionMinutes } from './intervals'

const at = (hour: number, minute = 0, day = 1) => new Date(2025, 2, day, hour, minute).getTime()
const minutes = (interval: { start: number; end: number }) => (interval.end - interval.start) / 60000

describe('pairVoiceSessions', () => {
  it('pairs a join with the next leave in the same channel', () => {
    const sessions = pairVoiceSessions([
      { join: true, time: at(10), channelId: 'v1', guildId: 'g1' },
      { join: false, time: at(11), channelId: 'v1' },
    ])
    expect(sessions).toHaveLength(1)
    expect(minutes(sessions[0])).toBe(60)
    expect(sessions[0]).toMatchObject({ channelId: 'v1', guildId: 'g1' })
  })

  it('accepts a leave at the join timestamp without consuming the next session', () => {
    const sessions = pairVoiceSessions([
      { join: true, time: at(10), channelId: 'v1' },
      { join: false, time: at(10), channelId: 'v1' },
      { join: true, time: at(10, 30), channelId: 'v1' },
      { join: false, time: at(11), channelId: 'v1' },
    ])
    expect(sessions.map(minutes)).toEqual([0, 30])
    expect(unionMinutes(sessions)).toBe(30)
  })

  it('does not close a session with a leave in another channel', () => {
    expect(pairVoiceSessions([
      { join: true, time: at(10), channelId: 'v1' },
      { join: false, time: at(11), channelId: 'v2' },
    ])).toEqual([])
  })

  it('drops a join without a later leave', () => {
    expect(pairVoiceSessions([{ join: true, time: at(10), channelId: 'v1' }])).toEqual([])
  })

  it('drops a pair longer than 24 hours', () => {
    expect(pairVoiceSessions([
      { join: true, time: at(10), channelId: 'v1' },
      { join: false, time: at(10, 1, 2), channelId: 'v1' },
    ])).toEqual([])
  })

  it('drops a join inside an accepted session of any channel', () => {
    const sessions = pairVoiceSessions([
      { join: true, time: at(10), channelId: 'v1' },
      { join: true, time: at(10, 30), channelId: 'v2' },
      { join: false, time: at(11), channelId: 'v1' },
      { join: false, time: at(11, 30), channelId: 'v2' },
    ])
    expect(sessions).toHaveLength(1)
    expect(sessions[0].channelId).toBe('v1')
  })

  it('processes joins in global time order regardless of input order', () => {
    const sessions = pairVoiceSessions([
      { join: false, time: at(11), channelId: 'v1' },
      { join: true, time: at(10, 30), channelId: 'v2' },
      { join: true, time: at(10), channelId: 'v1' },
      { join: false, time: at(11, 30), channelId: 'v2' },
    ])
    expect(sessions.map((item) => item.channelId)).toEqual(['v1'])
  })
})

describe('pairVoiceSessions with leave durations', () => {
  const HOUR = 3_600_000
  it('derives a session from the leave duration', () => {
    const sessions = pairVoiceSessions([{ join: false, time: at(11), channelId: 'v1', guildId: 'g1', duration: 5 * 60_000 }])
    expect(sessions).toEqual([{ start: at(11) - 5 * 60_000, end: at(11), channelId: 'v1', guildId: 'g1' }])
  })

  it('caps the duration at 24 hours', () => {
    const [session] = pairVoiceSessions([{ join: false, time: at(11, 0, 20), channelId: 'v1', duration: 72 * HOUR }])
    expect(minutes(session)).toBe(24 * 60)
  })

  it('ignores a non-positive or non-finite duration and pairs normally', () => {
    for (const duration of [0, -5, Number.NaN, undefined]) {
      const sessions = pairVoiceSessions([
        { join: true, time: at(10), channelId: 'v1' },
        { join: false, time: at(11), channelId: 'v1', duration },
      ])
      expect(sessions.map(minutes), String(duration)).toEqual([60])
    }
  })

  it('does not double count a join covered by a duration session', () => {
    const sessions = pairVoiceSessions([
      { join: true, time: at(10), channelId: 'v1' },
      { join: false, time: at(10, 30), channelId: 'v1', duration: 30 * 60_000 },
      { join: true, time: at(10, 10), channelId: 'v2' },
      { join: false, time: at(12), channelId: 'v2' },
    ])
    expect(sessions.map(minutes)).toEqual([30])
  })

  it('does not pair a join with a leave that carries a shorter duration', () => {
    const sessions = pairVoiceSessions([
      { join: true, time: at(10), channelId: 'v1' },
      { join: false, time: at(11), channelId: 'v1', duration: 10 * 60_000 },
    ])
    expect(sessions.map(minutes)).toEqual([10])
  })

  it('never overlaps sessions from different leaves', () => {
    const sessions = pairVoiceSessions([
      { join: false, time: at(11), channelId: 'v1', duration: 60 * 60_000 },
      { join: false, time: at(11, 30), channelId: 'v2', duration: 60 * 60_000 },
    ])
    expect(sessions.reduce((sum, item) => sum + minutes(item), 0)).toBe(90)
  })
})

describe('pairAppSessions', () => {
  it('pairs each end with the oldest pending start', () => {
    const sessions = pairAppSessions([
      { start: true, time: at(10), os: 'Windows' },
      { start: true, time: at(10, 30), os: 'Android' },
      { start: false, time: at(11) },
      { start: false, time: at(12) },
    ])
    expect(sessions.map((item) => [item.os, minutes(item)])).toEqual([['Windows', 60], ['Android', 90]])
  })

  it('discards starts older than 24 hours before the end', () => {
    expect(pairAppSessions([
      { start: true, time: at(10) },
      { start: false, time: at(10, 1, 2) },
    ])).toEqual([])
  })

  it('never pairs a negative duration', () => {
    expect(pairAppSessions([
      { start: false, time: at(10) },
      { start: true, time: at(11) },
    ])).toEqual([])
  })
})

describe('unionMinutes', () => {
  it('merges overlapping intervals', () => {
    expect(unionMinutes([{ start: at(10), end: at(11) }, { start: at(10, 30), end: at(12) }])).toBe(120)
  })
})

describe('nightMinutes', () => {
  it('counts 22:00 to 05:59 local time', () => {
    expect(nightMinutes({ start: at(21, 30), end: at(23) })).toBe(60)
    expect(nightMinutes({ start: at(10), end: at(12) })).toBe(0)
    expect(nightMinutes({ start: at(23), end: at(7, 0, 2) })).toBe(420)
  })
})

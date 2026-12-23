import { describe, expect, it, vi } from 'vitest'
import { createActivityAccumulator } from '../domain/activityStats'
import { readActivityStream } from './activityEvents'
import type { ActivityEvent } from './activityEvents'
import type { PackageEntry } from './packageTypes'

const LINES = 200_000
const CHUNK = 64 * 1024
const WANTED_CYCLE = ['join_voice_channel', 'leave_voice_channel', 'add_reaction', 'app_opened', 'session_start', 'session_end'] as const
const UNWANTED = ['voice_quality', 'channel_opened', 'message_viewed']
const YEAR_START = Date.UTC(2025, 0, 1)
const YEAR_SPAN = 364 * 24 * 3_600_000

const wantedTotal = Math.ceil(LINES / 4)

function lineAt(index: number): string {
  if (index % 4 !== 0) {
    return `{"event_type":"${UNWANTED[index % 3]}","timestamp":"\\"${new Date(YEAR_START + (index / LINES) * YEAR_SPAN).toISOString()}\\"","channel_id":${index}}`
  }
  const k = index / 4
  const type = WANTED_CYCLE[k % WANTED_CYCLE.length]
  const time = new Date(YEAR_START + (k / wantedTotal) * YEAR_SPAN).toISOString()
  const base = `{"event_type":"${type}","timestamp":"\\"${time}\\""`
  switch (type) {
    case 'join_voice_channel':
    case 'leave_voice_channel': return `${base},"channel_id":${100 + (k % 5)},"guild_id":7}`
    case 'add_reaction': return `${base},"emoji_name":"fire"}`
    case 'session_start':
    case 'session_end': return `${base},"os":"Windows"}`
    default: return `${base}}`
  }
}

describe('activity stream at scale', () => {
  it('streams 200,000 lines without text() and stays within the time budget', async () => {
    const text = vi.fn(async () => { throw new Error('text() must not be called') })
    const entry: PackageEntry = {
      path: 'Activity/analytics/events-2025-00000-of-00001.json',
      text,
      bytes: async () => new Uint8Array(),
      stream: async (onText) => {
        let chunk = ''
        for (let index = 0; index < LINES; index += 1) {
          chunk += `${lineAt(index)}\n`
          if (chunk.length >= CHUNK) { onText(chunk); chunk = '' }
        }
        if (chunk) onText(chunk)
      },
    }

    const started = performance.now()
    const events: ActivityEvent[] = []
    const { seenTypes, invalid } = await readActivityStream([entry], (event) => events.push(event))
    const accumulator = createActivityAccumulator({ seenTypes, channels: new Map(), serverNames: new Map(), serversNow: null })
    for (const event of events) accumulator.add(event)
    const year = accumulator.finishYear(2025)
    const elapsed = performance.now() - started

    const expected = (type: string) => Array.from({ length: wantedTotal }, (_, k) => WANTED_CYCLE[k % WANTED_CYCLE.length]).filter((t) => t === type).length
    expect(text).not.toHaveBeenCalled()
    expect(invalid.size).toBe(0)
    expect(events).toHaveLength(wantedTotal)
    expect(events.filter((event) => event.type === 'add_reaction')).toHaveLength(expected('add_reaction'))
    expect(events.filter((event) => event.type === 'join_voice_channel')).toHaveLength(expected('join_voice_channel'))
    expect([...seenTypes].sort()).toEqual([...WANTED_CYCLE].sort())
    expect(year.stats.reactions?.count).toBe(expected('add_reaction'))
    expect(year.stats.voice?.minutes).toBeGreaterThan(0)
    expect(year.stats.app.opens).toBe(expected('app_opened'))
    expect(elapsed).toBeLessThan(10_000)
  })
})

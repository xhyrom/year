import { describe, expect, it, vi } from 'vitest'
import { parseActivityLine, readActivityStream } from './activityEvents'
import type { ActivityEvent } from './activityEvents'
import type { ImportProgress, PackageEntry } from './packageTypes'

const reaction = '{"event_type":"add_reaction","timestamp":"\\"2025-03-01T10:00:00.000Z\\"","emoji_name":"fire","guild_id":123}'

describe('parseActivityLine', () => {
  it('parses a quoted timestamp and keeps ids as strings', () => {
    expect(parseActivityLine(reaction)).toEqual({
      type: 'add_reaction', time: Date.parse('2025-03-01T10:00:00.000Z'), emojiName: 'fire', guildId: '123',
    })
  })

  it('keeps a finite positive leave duration in milliseconds', () => {
    const line = (duration: string) => `{"event_type":"leave_voice_channel","timestamp":"2025-03-01T10:00:00.000Z","channel_id":"v1","duration":${duration}}`
    expect(parseActivityLine(line('300000'))).toMatchObject({ type: 'leave_voice_channel', duration: 300000 })
    expect(parseActivityLine(line('"nope"'))).not.toHaveProperty('duration')
    expect(parseActivityLine(line('-4'))).not.toHaveProperty('duration')
  })

  it('skips unwanted types without JSON.parse', () => {
    const spy = vi.spyOn(JSON, 'parse')
    expect(parseActivityLine('{"event_type":"voice_quality","timestamp":"2025-03-01T10:00:00.000Z"}')).toBe('skip')
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('marks a voice join without channel_id invalid', () => {
    expect(parseActivityLine('{"event_type":"join_voice_channel","timestamp":"2025-03-01T10:00:00.000Z"}')).toBe('invalid')
  })

  it('marks an unparseable timestamp invalid', () => {
    expect(parseActivityLine('{"event_type":"app_opened","timestamp":"nope"}')).toBe('invalid')
  })

  it('tolerates a BOM on the first line', () => {
    expect(parseActivityLine(`﻿{"event_type":"app_opened","timestamp":"2025-03-01T10:00:00.000Z","os":"Windows"}`))
      .toMatchObject({ type: 'app_opened', os: 'Windows' })
  })
})

describe('readActivityStream', () => {
  const lines = [
    reaction,
    '{"event_type":"join_voice_channel","timestamp":"2025-03-01T11:00:00.000Z","channel_id":5}',
    '{"event_type":"join_voice_channel","timestamp":"2025-03-01T11:00:00.000Z"}',
    '{"event_type":"voice_quality","timestamp":"2025-03-01T11:00:00.000Z"}',
    '{"event_type":"app_opened","timestamp":"2025-03-01T12:00:00.000Z"}',
  ].join('\n')

  function entry(path: string, text: string): PackageEntry {
    return {
      path, size: text.length,
      text: async () => text, bytes: async () => new Uint8Array(),
      stream: async (onText) => { for (let i = 0; i < text.length; i += 7) onText(text.slice(i, i + 7)) },
    }
  }

  it('reads events across chunked shards and reports progress', async () => {
    const events: ActivityEvent[] = []
    const progress: ImportProgress[] = []
    const result = await readActivityStream([entry('a', lines), entry('b', '')], (event) => events.push(event), (p) => progress.push(p))
    expect(events.map((event) => event.type)).toEqual(['add_reaction', 'join_voice_channel', 'app_opened'])
    expect([...result.seenTypes].sort()).toEqual(['add_reaction', 'app_opened', 'join_voice_channel'])
    expect(result.invalid.get('join_voice_channel')).toBe(1)
    expect(progress.length).toBeGreaterThan(0)
    expect(progress.every((p) => p.stage === 'activity')).toBe(true)
    expect(progress.at(-1)).toEqual({ stage: 'activity', current: lines.length, total: lines.length })
  })

  it('counts corrupt nonempty lines rejected by the type prefilter', async () => {
    const corrupt = [
      'not json',
      '{"timestamp":"2025-03-01T12:00:00.000Z"}',
      '{"event_type":42,"timestamp":"2025-03-01T12:00:00.000Z"}',
      '{"event_type":"app_opened","timestamp":',
      '{"event_type":"voice_quality","timestamp":"2025-03-01T12:00:00.000Z"}',
    ].join('\n')
    const result = await readActivityStream([entry('corrupt', corrupt)], () => {})
    expect(result.invalid.get('unknown')).toBe(3)
    expect(result.invalid.get('app_opened')).toBe(1)
    expect(result.invalid.get('voice_quality')).toBeUndefined()
  })

  it('falls back to text() without stream', async () => {
    const events: ActivityEvent[] = []
    const plain: PackageEntry = { path: 'a', text: async () => lines, bytes: async () => new Uint8Array() }
    await readActivityStream([plain], (event) => events.push(event))
    expect(events).toHaveLength(3)
  })
})

import { describe, expect, it } from 'vitest'
import { aggregateMessages, createStatsAccumulator } from './statistics'
import type { ChannelMeta, RewindMessage } from './rewind'

const profile = { id: 'me', username: 'tester', displayName: 'Tester' }
const channels = new Map<string, ChannelMeta>([['c', { id: 'c', name: 'general', guildId: 'g', guildName: 'Server', type: 'guild', recipients: [] }]])
const input: RewindMessage[] = [
  { id: '1', timestamp: '2025-01-01T12:00:00', channelId: 'c', contents: 'Prvá 🔥', attachments: [] },
  { id: '2', timestamp: '2025-01-02T23:00:00', channelId: 'c', contents: 'Druhá', attachments: ['a'] },
  { id: '3', timestamp: '2025-01-02T23:30:00', channelId: 'c', contents: 'Tretia', attachments: [] },
]

 describe('createStatsAccumulator', () => {
  it('builds exactly the same aggregates incrementally without a retained message corpus', () => {
    const accumulator = createStatsAccumulator(profile, 2025, channels)
    for (const message of input) accumulator.add(message)
    expect(accumulator.finish()).toEqual(aggregateMessages(input, channels, profile, 2025))
  })
})

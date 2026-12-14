import { describe, expect, it } from 'vitest'
import { deriveArchetype } from './archetypes'
import { aggregateMessages } from './statistics'
import type { ChannelMeta, RewindMessage } from './rewind'

const profile = { id: 'me', username: 'tester', displayName: 'Tester' }

function message(
  id: string,
  date: Date,
  contents: string,
  channelId = 'general',
  attachments: string[] = [],
): RewindMessage {
  return { id, timestamp: date.toISOString(), contents, channelId, attachments }
}

const channels = new Map<string, ChannelMeta>([
  ['general', { id: 'general', name: 'general', guildId: 'g1', guildName: 'Night FM', type: 'guild', recipients: [] }],
  ['random', { id: 'random', name: 'random', guildId: 'g2', guildName: 'Side Quest', type: 'guild', recipients: [] }],
  ['dm', { id: 'dm', type: 'dm', recipients: ['friend'], recipientNames: ['Mima'] }],
])

function fixture() {
  return [
    message('1', new Date(2025, 0, 1, 12), 'Ahoj svete 👋 👋 <:party:123>'),
    message('2', new Date(2025, 0, 1, 23), 'Dobrú noc', 'general', ['image.png']),
    message('3', new Date(2025, 0, 2, 0, 15), 'Nový deň'),
    message('4', new Date(2024, 11, 31, 12), 'abcd', 'random'),
    message('5', new Date(2025, 0, 3, 14), 'Neskôr', 'dm'),
  ]
}

describe('aggregateMessages', () => {
  it('counts message metrics and filters the selected year by the supplied messages', () => {
    const current = aggregateMessages(fixture().filter((item) => item.timestamp.startsWith('2025')), channels, profile, 2025)
    expect(current.messageCount).toBe(4)
    expect(current.wordCount).toBe(7)
    expect(current.attachmentCount).toBe(1)
    expect(current.activeDays).toBe(3)
    expect(current.longestStreak).toBe(3)
    expect(current.dmRatio).toBe(0.25)
    expect(current.averageWords).toBe(1.75)
    expect(current.year).toBe(2025)

    const characters = aggregateMessages([message('4', new Date(2024, 11, 31), 'abcd')], channels, profile, 2024)
    expect(characters.characterCount).toBe(4)
  })

  it('separates average attachments from the true share of messages with attachments', () => {
    const stats = aggregateMessages([
      message('media', new Date(2025, 0, 2, 12), 'štyri súbory', 'general', ['a', 'b', 'c', 'd']),
      message('text', new Date(2025, 0, 3, 12), 'bez prílohy'),
    ], channels, profile, 2025)
    expect(stats.attachmentRatio).toBe(2)
    expect(stats.attachmentMessageRatio).toBe(0.5)
    const archetype = deriveArchetype(stats)
    expect(archetype.id).toBe('media-mage')
    expect(archetype.explainers[0]).toContain('50%')
    expect(archetype.explainers[0]).not.toContain('200%')
  })

  it('counts Unicode and custom Discord emoji without returning message contents', () => {
    const stats = aggregateMessages([fixture()[0]], channels, profile, 2025)
    expect(stats.emojiCount).toBe(3)
    expect(stats.topEmojis).toEqual([
      { value: '👋', label: '👋', count: 2, custom: false },
      { value: ':party:', label: ':party:', count: 1, custom: true },
    ])
    expect(JSON.stringify(stats)).not.toContain('Ahoj svete')
  })

  it('builds local hourly, weekday and monthly activity and the busiest day', () => {
    const stats = aggregateMessages(fixture().filter((item) => item.timestamp.startsWith('2025')), channels, profile, 2025)
    expect(stats.hourly).toHaveLength(24)
    expect(stats.hourly[12]).toBe(1)
    expect(stats.hourly[23]).toBe(1)
    expect(stats.hourly[0]).toBe(1)
    expect(stats.hourly[14]).toBe(1)
    expect(stats.monthly[0]).toBe(4)
    expect(stats.monthly.reduce((sum, count) => sum + count, 0)).toBe(4)
    expect(stats.weekdays.reduce((sum, count) => sum + count, 0)).toBe(4)
    expect(stats.busiestDay).toMatchObject({ count: 2 })
    expect(new Date(`${stats.busiestDay?.date}T12:00:00`).getDate()).toBe(1)
    expect(stats.busiestMonth).toEqual({ month: 0, count: 4 })
  })

  it('ranks servers and conversations using package metadata and stable tie breaks', () => {
    const stats = aggregateMessages(fixture().filter((item) => item.timestamp.startsWith('2025')), channels, profile, 2025)
    expect(stats.topServers[0]).toMatchObject({ id: 'g1', label: 'Night FM', count: 3 })
    expect(stats.topConversations[0]).toMatchObject({ id: 'general', label: '#general', count: 3, kind: 'guild' })
    expect(stats.topConversations.find((item) => item.id === 'dm')).toMatchObject({ label: 'Mima', kind: 'dm' })
    expect(stats.uniqueServers).toBe(1)
    expect(stats.uniqueConversations).toBe(2)
  })

  it('handles empty and single-message inputs without invalid ratios or streaks', () => {
    const empty = aggregateMessages([], channels, profile, 2025)
    expect(empty).toMatchObject({ messageCount: 0, activeDays: 0, longestStreak: 0, dmRatio: 0, averageWords: 0, emojiCount: 0 })
    expect(empty.busiestDay).toBeNull()
    expect(empty.topConversations).toEqual([])

    const singleMessage = message('one', new Date(2025, 4, 5, 9), '')
    const single = aggregateMessages([singleMessage], channels, profile, 2025)
    expect(single.longestStreak).toBe(1)
    expect(single.wordCount).toBe(0)
    expect(single.hourly[9]).toBe(1)
  })

  it('ignores structurally invalid timestamps instead of poisoning every statistic', () => {
    const stats = aggregateMessages([{ id: 'bad', timestamp: 'not-a-date', contents: 'lost', attachments: [], channelId: 'general' }], channels, profile, 2025)
    expect(stats.messageCount).toBe(0)
    expect(stats.activeDays).toBe(0)
  })
})

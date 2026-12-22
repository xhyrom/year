import { describe, expect, it } from 'vitest'
import { deriveArchetype } from './archetypes'
import { aggregateMessages, createStatsAccumulator } from './statistics'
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

  it('counts flag and keycap emoji', () => {
    const stats = aggregateMessages([message('flags', new Date(2025, 0, 1, 12), '🇸🇰 1️⃣')], channels, profile, 2025)
    expect(stats.emojiCount).toBe(2)
  })

  it('sums habits and buckets message lengths without keeping text', () => {
    const words = (count: number) => Array.from({ length: count }, () => 'slovo').join(' ')
    const stats = aggregateMessages([
      message('a', new Date(2025, 0, 1, 10), words(1)),
      message('b', new Date(2025, 0, 1, 11), words(3)),
      message('c', new Date(2025, 0, 1, 12), words(10)),
      message('d', new Date(2025, 0, 1, 13), words(30)),
      message('e', new Date(2025, 0, 1, 14), words(60)),
      message('f', new Date(2025, 0, 1, 15), ''),
      message('g', new Date(2025, 0, 1, 16), 'Really? hahaha https://tenor.com/view/x <@7> @everyone'),
      message('h', new Date(2025, 0, 1, 17), 'WHAT ARE YOU DOING https://youtu.be/x'),
    ], channels, profile, 2025)
    expect(stats.habits.longestMessageWords).toBe(60)
    expect(stats.habits).toMatchObject({
      questionMessages: 1, laughMessages: 1, capsMessages: 1, linkMessages: 2, gifMessages: 1,
      mentionCount: 1, everyoneMentions: 1,
    })
    expect(stats.habits.topDomains).toEqual([{ domain: 'tenor.com', count: 1 }, { domain: 'youtube.com', count: 1 }])
  })

  it('buckets word counts 1, 3, 10, 30, 60 one each', () => {
    const words = (count: number) => Array.from({ length: count }, () => 'slovo').join(' ')
    const stats = aggregateMessages([1, 3, 10, 30, 60, 0].map((count, index) => message(String(index), new Date(2025, 0, 1, 8 + index), words(count))), channels, profile, 2025)
    expect(stats.habits.lengthBuckets).toEqual([1, 1, 1, 1, 1])
  })

  it('names the most-mentioned person and excludes mentions of yourself', () => {
    const stats = aggregateMessages([
      message('mentions', new Date(2025, 0, 1, 12), '<@999> <@999> <@123> <@!123>'),
    ], channels, { ...profile, id: '999' }, 2025, { personNames: new Map([['123', 'Mima']]) })
    expect(stats.habits.mostMentioned).toEqual({ id: '123', label: 'Mima', count: 2 })
  })

  it('uses a neutral most-mentioned label when no name is known', () => {
    const stats = aggregateMessages([message('mention', new Date(2025, 0, 1, 12), '<@456>')], channels, profile, 2025)
    expect(stats.habits.mostMentioned).toEqual({ id: '456', label: 'Someone you mention a lot', count: 1 })
    expect(aggregateMessages([], channels, profile, 2025).habits.mostMentioned).toBeNull()
  })

  it('breaks most-mentioned ties by id', () => {
    const stats = aggregateMessages([message('mentions', new Date(2025, 0, 1, 12), '<@2> <@1>')], channels, profile, 2025)
    expect(stats.habits.mostMentioned).toMatchObject({ id: '1', count: 1 })
  })

  it('records first and last message places without contents', () => {
    const stats = aggregateMessages([
      message('late', new Date(2025, 5, 1, 12), 'secret-last', 'dm'),
      message('early', new Date(2025, 0, 1, 12), 'secret-first', 'general'),
    ], channels, profile, 2025)
    expect(stats.moments.firstMessage).toEqual({ timestamp: new Date(2025, 0, 1, 12).toISOString(), placeId: 'general', placeLabel: '#general', kind: 'guild' })
    expect(stats.moments.lastMessage).toMatchObject({ placeId: 'dm', placeLabel: 'Mima', kind: 'dm' })
    expect(JSON.stringify(stats)).not.toContain('secret')
  })

  it('finds the peak hour, preferring the earliest on ties', () => {
    const stats = aggregateMessages([
      message('1', new Date(2025, 2, 9, 20, 5), 'a'),
      message('2', new Date(2025, 2, 9, 20, 6), 'a'),
      message('3', new Date(2025, 0, 5, 9, 5), 'a'),
      message('4', new Date(2025, 0, 5, 9, 6), 'a'),
    ], channels, profile, 2025)
    expect(stats.moments.peakHour).toEqual({ date: '2025-01-05', hour: 9, count: 2 })
  })

  it('breaks same-day peak hour ties by the earliest hour', () => {
    const stats = aggregateMessages([
      message('1', new Date(2025, 0, 5, 10, 5), 'a'),
      message('2', new Date(2025, 0, 5, 9, 5), 'a'),
    ], channels, profile, 2025)
    expect(stats.moments.peakHour).toEqual({ date: '2025-01-05', hour: 9, count: 1 })
  })

  it('finds the longest silence between active days', () => {
    const stats = aggregateMessages([
      message('1', new Date(2025, 0, 1, 12), 'a'),
      message('2', new Date(2025, 0, 2, 12), 'a'),
      message('3', new Date(2025, 0, 20, 12), 'a'),
    ], channels, profile, 2025)
    expect(stats.moments.longestSilence).toEqual({ days: 17, lastActive: '2025-01-02', comeback: '2025-01-20' })
    const single = aggregateMessages([message('1', new Date(2025, 0, 1, 12), 'a')], channels, profile, 2025)
    expect(single.moments.longestSilence).toBeNull()
  })

  it('counts conversations and servers first seen this year', () => {
    const accumulator = createStatsAccumulator(profile, 2025, channels)
    const extra = new Map(channels)
    extra.set('group', { id: 'group', type: 'group', name: 'Crew', recipients: ['a', 'b'] })
    for (const item of [
      message('1', new Date(2025, 0, 1, 12), 'a', 'dm'),
      message('2', new Date(2025, 0, 1, 13), 'a', 'group'),
      message('3', new Date(2025, 0, 1, 14), 'a', 'general'),
    ]) accumulator.add(item, extra.get(item.channelId))
    const stats = accumulator.finish({
      firstYearByChannel: new Map([['dm', 2024], ['group', 2025]]),
      firstYearByGuild: new Map([['g1', 2025]]),
    })
    expect(stats.moments.newConversations).toBe(1)
    expect(stats.moments.newServers).toBe(1)
  })

  it('computes the conversation split', () => {
    const extra = new Map(channels)
    extra.set('group', { id: 'group', type: 'group', name: 'Crew', recipients: ['a', 'b'] })
    const stats = aggregateMessages([
      message('1', new Date(2025, 0, 1, 12), 'a', 'general'),
      message('2', new Date(2025, 0, 1, 13), 'a', 'random'),
      message('3', new Date(2025, 0, 1, 14), 'a', 'dm'),
      message('4', new Date(2025, 0, 1, 15), 'a', 'group'),
    ], extra, profile, 2025)
    expect(stats.people.split).toEqual({ servers: 0.5, dms: 0.25, groups: 0.25 })
    expect(stats.activity).toBeNull()
  })

  it('lists only active days in date order, adding up to the message count', () => {
    const stats = aggregateMessages([
      message('1', new Date(2025, 10, 3, 12), 'a'),
      message('2', new Date(2025, 0, 20, 23, 59), 'a'),
      message('3', new Date(2025, 0, 2, 0, 1), 'a'),
      message('4', new Date(2025, 0, 20, 9), 'a'),
    ], channels, profile, 2025)
    expect(stats.daily).toEqual([
      { date: '2025-01-02', count: 1 },
      { date: '2025-01-20', count: 2 },
      { date: '2025-11-03', count: 1 },
    ])
    expect(stats.daily.reduce((sum, day) => sum + day.count, 0)).toBe(stats.messageCount)
    expect(aggregateMessages([], channels, profile, 2025).daily).toEqual([])
  })

  it('ignores structurally invalid timestamps instead of poisoning every statistic', () => {
    const stats = aggregateMessages([{ id: 'bad', timestamp: 'not-a-date', contents: 'lost', attachments: [], channelId: 'general' }], channels, profile, 2025)
    expect(stats.messageCount).toBe(0)
    expect(stats.activeDays).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'
import { buildPeople, dmNameFromIndex } from './people'
import type { PeopleInput } from './people'
import type { ChannelMeta } from './rewind'

const split = { servers: 0, dms: 0.5, groups: 0.5 }

function input(overrides: Partial<PeopleInput> = {}): PeopleInput {
  return {
    channels: new Map(),
    personNames: new Map(),
    messagesByChannel: new Map(),
    mentionsByUser: new Map(),
    groupMentions: new Map(),
    groupHourly: new Map(),
    voiceMinutesByChannel: null,
    messageCount: 1000,
    split,
    voiceSplit: null,
    ...overrides,
  }
}

const dm = (id: string, who: string): ChannelMeta => ({ id, type: 'dm', recipients: [who] })
const group = (id: string, members: string[], name?: string): ChannelMeta => ({ id, type: 'group', recipients: members, name })

describe('buildPeople', () => {
  it('scores DM messages, voice, mentions and shared group activity', () => {
    const people = buildPeople(input({
      channels: new Map([['d1', dm('d1', 'mima')], ['g1', group('g1', ['mima', 'a', 'b'])]]),
      personNames: new Map([['mima', 'Mima']]),
      messagesByChannel: new Map([['d1', 100], ['g1', 90]]),
      voiceMinutesByChannel: new Map([['d1', 30], ['g1', 30]]),
      mentionsByUser: new Map([['mima', 4]]),
    }))
    expect(people.sidekick).toEqual({
      id: 'mima', label: 'Mima', score: 182,
      dmMessages: 100, dmVoiceMinutes: 30, mentions: 4, groupMessages: 90, groupVoiceMinutes: 30,
    })
    expect(people.split).toEqual(split)
  })

  it('keeps a crew that has voice minutes but no messages', () => {
    const people = buildPeople(input({
      channels: new Map([['g1', group('g1', ['a', 'b'], 'Voice Crew')], ['g2', group('g2', ['c'], 'Silent')]]),
      voiceMinutesByChannel: new Map([['g1', 45]]),
    }))
    expect(people.crews).toHaveLength(1)
    expect(people.crews[0]).toMatchObject({ id: 'g1', messages: 0, share: 0, voiceMinutes: 45, busiestHour: null })
  })

  it('lets a group-only friend win', () => {
    const people = buildPeople(input({
      channels: new Map([['d1', dm('d1', 'mima')], ['g1', group('g1', ['nico', 'x'])]]),
      messagesByChannel: new Map([['d1', 150], ['g1', 400]]),
    }))
    expect(people.sidekick?.id).toBe('nico')
    expect(people.sidekick?.score).toBe(200)
  })

  it('breaks ties by id ascending, returns null at zero score', () => {
    const tied = buildPeople(input({
      channels: new Map([['d1', dm('d1', 'zed')], ['d2', dm('d2', 'amy')]]),
      messagesByChannel: new Map([['d1', 5], ['d2', 5]]),
    }))
    expect(tied.sidekick?.id).toBe('amy')
    expect(buildPeople(input({ channels: new Map([['d1', dm('d1', 'zed')]]) })).sidekick).toBeNull()
  })

  it('never lists the user: candidates come only from recipients and mentions', () => {
    const people = buildPeople(input({
      channels: new Map([['d1', dm('d1', 'mima')]]),
      messagesByChannel: new Map([['d1', 5]]),
    }))
    expect(people.sidekick?.id).toBe('mima')
  })

  it('keeps voice parts null without voice data and labels unnamed people', () => {
    const people = buildPeople(input({
      channels: new Map([['d1', dm('d1', 'mima')]]),
      messagesByChannel: new Map([['d1', 5]]),
    }))
    expect(people.sidekick).toMatchObject({ label: 'Unnamed contact', dmVoiceMinutes: null, groupVoiceMinutes: null })
  })

  it('ranks the top 3 crews with labels, top mention and busiest hour', () => {
    const hours = Array.from({ length: 24 }, () => 0)
    hours[21] = 7
    const people = buildPeople(input({
      channels: new Map([
        ['g1', group('g1', ['a', 'b'], 'Squad')],
        ['g2', group('g2', ['a', 'b'])],
        ['g3', group('g3', ['c'])],
        ['g4', group('g4', [])],
        ['g5', group('g5', ['d'])],
      ]),
      personNames: new Map([['a', 'Ann'], ['b', 'Bob']]),
      messagesByChannel: new Map([['g1', 200], ['g2', 100], ['g3', 50], ['g4', 40], ['g5', 1]]),
      groupMentions: new Map([['g1', new Map([['a', 1], ['b', 3]])]]),
      groupHourly: new Map([['g1', hours]]),
    }))
    expect(people.crews.map((crew) => crew.id)).toEqual(['g1', 'g2', 'g3'])
    expect(people.crews[0]).toMatchObject({ label: 'Squad', members: ['Ann', 'Bob'], messages: 200, share: 0.2, voiceMinutes: null, topMention: 'Bob', busiestHour: 21 })
    expect(people.crews[1]).toMatchObject({ label: 'Ann, Bob', topMention: null, busiestHour: null })
    expect(people.crews[2]).toMatchObject({ label: 'Member 1', members: ['Member 1'] })
    const withEmpty = buildPeople(input({
      channels: new Map([['g4', group('g4', [])]]),
      messagesByChannel: new Map([['g4', 40]]),
      voiceMinutesByChannel: new Map([['g4', 20]]),
    }))
    expect(withEmpty.crews[0]).toMatchObject({ label: 'Group chat', voiceMinutes: 20, members: [] })
  })
})

describe('dmNameFromIndex', () => {
  it('extracts names from direct message labels', () => {
    expect(dmNameFromIndex('Direct Message with mima#0')).toBe('mima')
    expect(dmNameFromIndex('Direct Message with Sam')).toBe('Sam')
    expect(dmNameFromIndex('general')).toBeNull()
  })
})

import { describe, expect, it, vi } from 'vitest'
import { parsePackage } from './parsePackage'
import type { PackageEntry } from './packageTypes'

const encoder = new TextEncoder()

function entry(path: string, value: string | Uint8Array): PackageEntry {
  const bytes = typeof value === 'string' ? encoder.encode(value) : value
  return { path, text: async () => new TextDecoder().decode(bytes), bytes: async () => bytes }
}

const user = {
  id: 'me',
  username: 'tester',
  global_name: 'Test Pilot',
  email: 'private@example.com',
  relationships: [{ id: 'relationship', type: 1, user: { id: 'friend', username: 'mima', global_name: 'Mima' } }],
}

const channels = [
  { id: '123', type: 0, name: 'general', guild: { id: 'g1', name: 'Night FM' } },
  { id: '456', type: 1, recipients: ['me', 'friend'] },
]

const messages = [{ ID: '1', Timestamp: '2025-01-01 12:00:00+00:00', Contents: 'Ahoj 🔥', Attachments: 'https://cdn.invalid/a.png' }]

function packageEntries(format: 'json' | 'csv'): PackageEntry[] {
  const transcript = format === 'json'
    ? JSON.stringify(messages)
    : 'ID,Timestamp,Contents,Attachments\n1,"2025-01-01 12:00:00+00:00","Ahoj 🔥",https://cdn.invalid/a.png\n'
  return [
    entry('Account/user.json', JSON.stringify(user)),
    entry('Account/avatar.png', new Uint8Array([1, 2, 3, 4])),
    entry('Messages/index.json', JSON.stringify({ c123: 'general', c456: 'Mima' })),
    ...channels.map((channel) => entry(`Messages/c${channel.id}/channel.json`, JSON.stringify(channel))),
    entry(`Messages/c123/messages.${format}`, transcript),
    entry('Messages/c456/messages.json', '[]'),
  ]
}

describe('parsePackage', () => {
  it.each(['json', 'csv'] as const)('parses the official %s transcript variant locally', async (format) => {
    const result = await parsePackage(packageEntries(format))
    expect(result.yearOptions).toEqual([2025])
    expect(result.profile).toMatchObject({ id: 'me', username: 'tester', displayName: 'Test Pilot' })
    expect(result.profile.avatarDataUrl).toMatch(/^data:image\/png;base64,/)
    expect(result.years[2025]).toMatchObject({ messageCount: 1, wordCount: 1, attachmentCount: 1 })
    expect(result.years[2025].topConversations[0]).toMatchObject({ label: '#general', guildName: 'Night FM' })
    expect(JSON.stringify(result)).not.toContain('Ahoj 🔥')
    expect(JSON.stringify(result)).not.toContain('private@example.com')
  })

  it('imports a localized, wrapped package like the English one and tolerates a BOM', async () => {
    const english = await parsePackage(packageEntries('json'))
    const rerooted = await Promise.all(packageEntries('json').map(async (item) => entry(
      `Discord Data/${item.path.replace(/^Account\//, 'Cuenta/').replace(/^Messages\//, 'Mensajes/')}`,
      await item.bytes(),
    )))
    const result = await parsePackage(rerooted)
    expect(result.years[2025]).toEqual(english.years[2025])

    const bom = packageEntries('json').filter((item) => !item.path.endsWith('c123/messages.json'))
    bom.push(entry('Messages/c123/messages.json', `\uFEFF${JSON.stringify(messages)}`))
    expect((await parsePackage(bom)).years[2025].messageCount).toBe(1)
  })

  it('streams activity from a wrapped localized package and warns about unreadable events', async () => {
    const activity = [
      '{"event_type":"app_opened","timestamp":"2025-03-01T12:00:00.000Z"}',
      '{"event_type":"join_voice_channel","timestamp":"2025-03-01T12:00:00.000Z"}',
    ].join('\n')
    const wrapped = await Promise.all(packageEntries('json').map(async (item) => entry(
      `Discord Data/${item.path.replace(/^Account\//, 'Cuenta/').replace(/^Messages\//, 'Mensajes/')}`,
      await item.bytes(),
    )))
    wrapped.push(entry('Discord Data/Actividad/analytics/events-2025-00000-of-00001.json', activity))
    const progress: string[] = []
    const announced = new Set<boolean | undefined>()
    const result = await parsePackage(wrapped, (p) => { progress.push(p.stage); announced.add(p.hasActivity) })
    expect([...announced]).toEqual([true])
    expect(result.warnings).toContain('1 join_voice_channel events could not be read.')
    expect(progress).toContain('activity')
  })

  it('announces from the start that a package has no activity', async () => {
    const announced = new Set<boolean | undefined>()
    await parsePackage(packageEntries('json'), (p) => announced.add(p.hasActivity))
    expect([...announced]).toEqual([false])
  })

  const shard = (folder: string, lines: string[]) => entry(`${folder}/events-2025-00000-of-00001.json`, lines.join('\n'))
  const noTranscripts = () => packageEntries('json').filter((item) => !item.path.includes('/messages.'))

  it('imports a package with analytics but no transcripts as an activity-only year', async () => {
    const result = await parsePackage([
      ...noTranscripts(),
      entry('Servers/index.json', JSON.stringify({ g1: 'Night FM', g2: 'Side Quest' })),
      entry('Servers/1234567890123456/guild.json', JSON.stringify({ id: '1234567890123456', name: 'Guild File' })),
      shard('Activity/analytics', [
        '{"event_type":"join_voice_channel","timestamp":"2024-03-01T10:00:00.000Z","channel_id":"456"}',
        '{"event_type":"leave_voice_channel","timestamp":"2024-03-01T10:30:00.000Z","channel_id":"456"}',
        '{"event_type":"app_opened","timestamp":"2023-03-01T10:00:00.000Z"}',
      ]),
    ])
    expect(result.yearOptions).toEqual([2024, 2023])
    expect(result.activityStream).toBe('analytics')
    expect(result.years[2024].messageCount).toBe(0)
    expect(result.years[2024].activity?.voice?.minutes).toBe(30)
    expect(result.years[2024].activity?.community.serversNow).toBe(2)
    expect(result.years[2024].people.sidekick).toMatchObject({ id: 'friend', dmMessages: 0, dmVoiceMinutes: 30 })
    expect(result.years[2024].people.voiceSplit).toEqual({ servers: 0, dms: 1, groups: 0 })
  })

  it('still rejects a package with neither messages nor activity', async () => {
    await expect(parsePackage([...noTranscripts(), shard('Activity/analytics', ['{"event_type":"unrelated","timestamp":"2025-01-01T00:00:00Z"}'])])).rejects.toMatchObject({ code: 'EMPTY_PACKAGE' })
  })

  it('reports unknown rather than zero for event types a reporting stream lacks', async () => {
    const result = await parsePackage([
      ...packageEntries('json'),
      shard('Activity/reporting', ['{"event_type":"app_opened","timestamp":"2025-01-01T12:00:00.000Z"}']),
    ])
    expect(result.activityStream).toBe('reporting')
    expect(result.years[2025].activity?.community.messagesEdited).toBeNull()
    expect(result.years[2025].activity?.app.opens).toBe(1)
    expect(result.years[2025].activity?.voice).toBeNull()
  })

  it('has no activity stats without an activity stream', async () => {
    const result = await parsePackage(packageEntries('json'))
    expect(result.activityStream).toBeNull()
    expect(result.years[2025].activity).toBeNull()
  })

  it('continues without activity when reading the stream fails', async () => {
    const broken: PackageEntry = {
      ...entry('Activity/analytics/events-2025-00000-of-00001.json', ''),
      stream: async () => { throw new Error('boom') },
    }
    const result = await parsePackage([...packageEntries('json'), broken])
    expect(result.warnings).toContain('Activity data could not be read; the recap continues without it.')
    expect(result.activityStream).toBeNull()
    expect(result.years[2025].activity).toBeNull()
    expect(result.years[2025].messageCount).toBe(1)
  })

  it('collects private insights without leaking them into the period stats', async () => {
    const entries = [
      ...packageEntries('json').filter((item) => item.path !== 'Account/user.json'),
      entry('Account/user.json', JSON.stringify({ ...user, connections: [{ type: 'steam', name: 'SecretSteamName', id: '777' }], predicted_age: '25-34' })),
      entry('Account/user_data_exports/discord_billing/payments.json', JSON.stringify([{ status: 1, amount: 999, currency: 'eur', created_at: '2025-06-01T12:00:00Z' }])),
      entry('Ads/traits.json', JSON.stringify({ day_pt: '2026-01-01T00:00:00', user_id: '999', reg_country_code: 'SK', genre_names_l90: ['SecretTraitXyz'] })),
    ]
    const result = await parsePackage(entries)
    expect(result.privateInsights.allTime.spend).toEqual([{ currency: 'EUR', amount: 9.99, count: 1 }])
    expect(result.privateInsights.adTraits).toEqual([{ label: 'Game genres', values: ['SecretTraitXyz'] }])
    expect(JSON.stringify(result.privateInsights.adTraits)).not.toMatch(/2026-01-01|999|SK/)
    expect(result.privateInsights.ageSignals).toEqual({ predictedAge: '25-34' })
    expect(result.privateInsights.account?.connections).toEqual([{ type: 'steam', count: 1 }])
    const years = JSON.stringify(result.years)
    for (const secret of ['SecretTraitXyz', 'SecretSteamName', '9.99', '25-34']) expect(years).not.toContain(secret)
  })

  it('uses guild files as server names when the index has none', async () => {
    const result = await parsePackage([
      ...noTranscripts(),
      entry('Servers/1234567890123456/guild.json', JSON.stringify({ id: '1234567890123456', name: 'Guild File' })),
      shard('Activity/analytics', [
        '{"event_type":"join_voice_channel","timestamp":"2025-03-01T10:00:00.000Z","channel_id":"v1","guild_id":"1234567890123456"}',
        '{"event_type":"leave_voice_channel","timestamp":"2025-03-01T10:30:00.000Z","channel_id":"v1","guild_id":"1234567890123456"}',
      ]),
    ])
    expect(result.years[2025].activity?.voice?.topPlaces[0]).toMatchObject({ label: 'Guild File' })
    expect(result.years[2025].activity?.community.serversNow).toBeNull()
  })

  it('continues when the optional server index text cannot be read', async () => {
    const brokenIndex: PackageEntry = {
      ...entry('Servers/index.json', ''),
      text: async () => { throw new Error('server index unavailable') },
    }
    const result = await parsePackage([
      ...noTranscripts(),
      brokenIndex,
      entry('Servers/1234567890123456/guild.json', JSON.stringify({ id: '1234567890123456', name: 'Guild File' })),
      shard('Activity/analytics', ['{"event_type":"app_opened","timestamp":"2025-03-01T10:00:00.000Z"}']),
    ])
    expect(result.yearOptions).toEqual([2025])
    expect(result.years[2025].activity?.community.serversNow).toBeNull()
    expect(result.warnings).toContain('Server index could not be read; continuing without it.')
  })

  it('continues without a guild name when its optional text cannot be read', async () => {
    const brokenGuild: PackageEntry = {
      ...entry('Servers/1234567890123456/guild.json', ''),
      text: async () => { throw new Error('guild unavailable') },
    }
    const result = await parsePackage([
      ...noTranscripts(),
      entry('Servers/index.json', JSON.stringify({})),
      brokenGuild,
      shard('Activity/analytics', [
        '{"event_type":"join_voice_channel","timestamp":"2025-03-01T10:00:00.000Z","channel_id":"v1","guild_id":"1234567890123456"}',
        '{"event_type":"leave_voice_channel","timestamp":"2025-03-01T10:30:00.000Z","channel_id":"v1"}',
      ]),
    ])
    expect(result.years[2025].activity?.voice?.minutes).toBe(30)
    expect(result.years[2025].activity?.voice?.topPlaces[0].label).not.toBe('Guild File')
    expect(result.warnings).toContain('Server file could not be read; continuing without it.')
  })

  it('reads only complete ads path segments when collecting optional traits', async () => {
    const falsePositives = ['uploads', 'downloads', 'threads'].map((folder) => ({
      ...entry(`${folder}/traits.json`, JSON.stringify([`${folder}-secret`])),
      text: vi.fn(async () => JSON.stringify([`${folder}-secret`])),
    }))
    const result = await parsePackage([
      ...packageEntries('json'),
      ...falsePositives,
      entry('Ads/traits.json', JSON.stringify({ genre_names_l90: ['gaming'] })),
    ])
    for (const file of falsePositives) expect(file.text).not.toHaveBeenCalled()
    expect(result.privateInsights.adTraits).toEqual([{ label: 'Game genres', values: ['gaming'] }])
  })

  it('maps string channel types from current exports', async () => {
    const types: [string, string, string][] = [
      ['GUILD_TEXT', 'guild', '1'], ['GUILD_VOICE', 'guild', '2'], ['GUILD_ANNOUNCEMENT', 'guild', '3'], ['PUBLIC_THREAD', 'guild', '4'],
      ['ANNOUNCEMENT_THREAD', 'guild', '5'], ['private_thread', 'guild', '6'], ['DM', 'dm', '7'], ['GROUP_DM', 'group', '8'],
    ]
    const entries = [
      entry('Account/user.json', JSON.stringify(user)),
      ...types.flatMap(([type, , id]) => [
        entry(`Messages/c${id}/channel.json`, JSON.stringify({ id, type, recipients: ['me', 'friend'] })),
        entry(`Messages/c${id}/messages.json`, JSON.stringify(messages)),
      ]),
    ]
    const result = await parsePackage(entries)
    expect(JSON.stringify(result.years[2025].topConversations.map((item) => [item.id, item.kind]).sort()))
      .toBe(JSON.stringify(types.map(([, kind, id]) => [id, kind]).sort()))
  })

  it('treats naive transcript timestamps as UTC', async () => {
    const run = async (timestamp: string) => {
      const entries = packageEntries('json').filter((item) => !item.path.endsWith('c123/messages.json'))
      entries.push(entry('Messages/c123/messages.json', JSON.stringify([{ ID: '1', Timestamp: timestamp, Contents: 'x', Attachments: '' }])))
      return (await parsePackage(entries)).years[2025]
    }
    const naive = await run('2025-07-04 18:55:35')
    expect(naive).toEqual(await run('2025-07-04 18:55:35+00:00'))
    expect(naive).toEqual(await run('2025-07-04 18:55:35Z'))
    expect(naive).not.toEqual(await run('2025-07-04 18:55:35+05:00'))
  })

  it('reads payments from a records object', async () => {
    const entries = [
      ...packageEntries('json'),
      entry('Account/user_data_exports/discord_billing/payments.json', JSON.stringify({ generated_at: 'x', record_count: 1, records: [{ status: 1, amount: 999, currency: 'eur', created_at: '2025-06-01T12:00:00Z' }] })),
    ]
    expect((await parsePackage(entries)).privateInsights.allTime.spend).toEqual([{ currency: 'EUR', amount: 9.99, count: 1 }])
  })

  it('does not warn about ignored activity folders when a recognised stream was read', async () => {
    const result = await parsePackage([
      ...packageEntries('json'),
      shard('Activity/analytics', ['{"event_type":"app_opened","timestamp":"2025-03-01T10:00:00.000Z"}']),
      shard('Activity/modeling', ['{"event_type":"app_opened","timestamp":"2025-03-01T10:00:00.000Z"}']),
    ])
    expect(result.activityStream).toBe('analytics')
    expect(result.warnings.some((warning) => warning.includes('modeling'))).toBe(false)
  })

  it('uses relationship names for DMs without network lookups', async () => {
    const entries = packageEntries('json')
    entries.push(entry('MESSAGES/C456/messages.json', JSON.stringify([{ id: '2', timestamp: '2025-02-01T12:00:00Z', contents: 'DM', attachments: [] }])))
    const result = await parsePackage(entries)
    expect(result.years[2025].topConversations.find((item) => item.id === '456')).toMatchObject({ id: '456', label: 'Mima', kind: 'dm' })
  })

  it('names the sidekick from the messages index when the DM partner is not a friend', async () => {
    const result = await parsePackage([
      entry('Account/user.json', JSON.stringify({ id: 'me', username: 'tester' })),
      entry('Messages/index.json', JSON.stringify({ c789: 'Direct Message with sam#0' })),
      entry('Messages/c789/channel.json', JSON.stringify({ id: '789', type: 1, recipients: ['me', 'stranger'] })),
      entry('Messages/c789/messages.json', JSON.stringify([{ id: '1', timestamp: '2025-02-01T12:00:00Z', contents: 'hi', attachments: [] }])),
    ])
    expect(result.years[2025].people.sidekick).toMatchObject({ id: 'stranger', label: 'sam', dmMessages: 1 })
  })

  it('accepts mixed-case paths and JSON keys and keeps only valid years', async () => {
    const result = await parsePackage([
      entry('messages/C777/channel.json', JSON.stringify({ id: '777', type: 0, name: 'random', guild: { id: 'g2', name: 'Other' } })),
      entry('MESSAGES/C777/MESSAGES.JSON', JSON.stringify([
        { ID: 'valid', TimeStamp: '2024-03-01T10:00:00Z', Contents: 'platná', ATTACHMENTS: [] },
        { ID: 'invalid', TIMESTAMP: 'invalid', Contents: 'neplatná', AtTaChMeNtS: [] },
      ])),
    ])
    expect(result.yearOptions).toEqual([2024])
    expect(result.years[2024].messageCount).toBe(1)
  })

  it('works with a sparse package and reports missing optional profile data', async () => {
    const result = await parsePackage([
      entry('messages/c123/channel.json', JSON.stringify(channels[0])),
      entry('messages/c123/messages.json', JSON.stringify(messages)),
    ])
    expect(result.profile.displayName).toBe('Discord user')
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.years[2025].messageCount).toBe(1)
  })

  it('processes a generated 10000-message multi-channel package incrementally', async () => {
    const entries: PackageEntry[] = []
    for (let channel = 0; channel < 4; channel += 1) {
      const id = String(channel + 1)
      entries.push(entry(`Messages/c${id}/channel.json`, JSON.stringify({ id, type: 0, name: `room-${id}`, guild: { id: 'g', name: 'Generated Server' } })))
      entries.push(entry(`Messages/c${id}/messages.json`, JSON.stringify(Array.from({ length: 2500 }, (_, index) => ({
        ID: `${id}-${index}`,
        TimeStamp: new Date(2025, 0, index % 100 + 1, index % 24).toISOString(),
        Contents: `Sprava ${index} ${index % 3 === 0 ? '🔥' : ''}`,
        Attachments: index % 100 === 0 ? ['file.png'] : [],
      })))))
    }
    const result = await parsePackage(entries)
    expect(result.years[2025].messageCount).toBe(10_000)
    expect(result.years[2025].topConversations).toHaveLength(4)
    expect(result.years[2025].topConversations.every((conversation) => conversation.count === 2500)).toBe(true)
    expect(JSON.stringify(result)).not.toContain('Sprava 0')
  })

  it('rejects malformed transcript JSON with a stable error code', async () => {
    await expect(parsePackage([entry('messages/c1/messages.json', '{broken')])).rejects.toMatchObject({ code: 'INVALID_PACKAGE' })
  })

  it('rejects a package without any valid messages separately', async () => {
    await expect(parsePackage([])).rejects.toMatchObject({ code: 'EMPTY_PACKAGE' })
    await expect(parsePackage([entry('messages/c1/messages.json', JSON.stringify([{ id: 'x', timestamp: 'bad', contents: 'x' }]))])).rejects.toMatchObject({ code: 'EMPTY_PACKAGE' })
  })
})

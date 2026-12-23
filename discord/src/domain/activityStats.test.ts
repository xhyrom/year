import { describe, expect, it } from 'vitest'
import { createActivityAccumulator } from './activityStats'
import type { ActivityEvent } from '../import/activityEvents'
import type { ChannelMeta } from './rewind'

const at = (year: number, month: number, day: number, hour: number, minute = 0) => new Date(year, month - 1, day, hour, minute).getTime()

const channels = new Map<string, ChannelMeta>([
  ['dm1', { id: 'dm1', type: 'dm', recipients: ['mima'], recipientNames: ['Mima'] }],
  ['grp1', { id: 'grp1', type: 'group', recipients: ['a', 'b'], name: 'Weekend Crew' }],
])
const serverNames = new Map([['g1', 'Night FM']])

function build(events: ActivityEvent[], seen?: string[], serversNow: number | null = 4) {
  const seenTypes = new Set(seen ?? events.map((event) => event.type))
  const accumulator = createActivityAccumulator({ seenTypes, channels, serverNames, serversNow })
  for (const event of events) accumulator.add(event)
  return accumulator
}

describe('voice statistics from leave durations', () => {
  it('uses the leave duration and falls back to pairing without it', () => {
    const year = build([
      { type: 'join_voice_channel', time: at(2025, 3, 1, 10), channelId: 'v1' },
      { type: 'leave_voice_channel', time: at(2025, 3, 1, 12), channelId: 'v1', duration: 5 * 60_000 },
      { type: 'join_voice_channel', time: at(2025, 3, 2, 10), channelId: 'v1' },
      { type: 'leave_voice_channel', time: at(2025, 3, 2, 11), channelId: 'v1' },
    ]).finishYear(2025)
    expect(year.stats.voice?.minutes).toBe(65)
  })
})

describe('voice statistics', () => {
  const events: ActivityEvent[] = [
    { type: 'join_voice_channel', time: at(2025, 3, 1, 21, 30), channelId: 'v1', guildId: 'g1' },
    { type: 'leave_voice_channel', time: at(2025, 3, 1, 23), channelId: 'v1', guildId: 'g1' },
    { type: 'join_voice_channel', time: at(2025, 3, 2, 10), channelId: 'dm1' },
    { type: 'leave_voice_channel', time: at(2025, 3, 2, 10, 30), channelId: 'dm1' },
    { type: 'join_voice_channel', time: at(2025, 3, 2, 12), channelId: 'grp1' },
    { type: 'leave_voice_channel', time: at(2025, 3, 2, 12, 10), channelId: 'grp1' },
    { type: 'join_voice_channel', time: at(2024, 12, 31, 20), channelId: 'v1', guildId: 'g1' },
    { type: 'leave_voice_channel', time: at(2024, 12, 31, 21), channelId: 'v1', guildId: 'g1' },
  ]

  it('summarises a year by the join year', () => {
    const year = build(events).finishYear(2025)
    expect(year.stats.voice).toEqual({
      minutes: 130,
      days: 2,
      longest: { minutes: 90, date: '2025-03-01' },
      nightShare: 60 / 130,
      topPlaces: [
        { id: 'g1', label: 'Night FM', count: 90, kind: 'guild' },
        { id: 'dm1', label: 'Mima', count: 30, kind: 'dm' },
        { id: 'grp1', label: 'Weekend Crew', count: 10, kind: 'group' },
      ],
    })
    expect(year.voiceMinutesByChannel).toEqual(new Map([['v1', 90], ['dm1', 30], ['grp1', 10]]))
    expect(year.voiceSplit).toEqual({ servers: 90 / 130, dms: 30 / 130, groups: 10 / 130 })
    expect(build(events).finishYear(2024).stats.voice?.minutes).toBe(60)
  })

  it('lists the years that have activity', () => {
    expect(build(events).years().sort()).toEqual([2024, 2025])
  })
})

describe('app statistics', () => {
  const events: ActivityEvent[] = [
    { type: 'app_opened', time: at(2025, 5, 1, 9) },
    { type: 'app_opened', time: at(2025, 5, 2, 9, 30) },
    { type: 'app_opened', time: at(2025, 5, 3, 20) },
    { type: 'session_start', time: at(2025, 5, 1, 9), os: 'Windows' },
    { type: 'session_end', time: at(2025, 5, 1, 10) },
    { type: 'session_start', time: at(2025, 5, 1, 9, 30), os: 'Android' },
    { type: 'session_end', time: at(2025, 5, 1, 10, 30) },
    { type: 'session_start', time: at(2025, 5, 2, 9), os: 'Mac OS X' },
    { type: 'session_end', time: at(2025, 5, 2, 9, 30) },
    { type: 'session_start', time: at(2025, 5, 3, 9), os: 'Playstation' },
    { type: 'session_end', time: at(2025, 5, 3, 9, 10) },
  ]

  it('counts opens, the busiest hour, union session minutes and devices', () => {
    const { app } = build(events).finishYear(2025).stats
    expect(app.opens).toBe(3)
    expect(app.busiestOpenHour).toBe(9)
    expect(app.sessionMinutes).toBe(90 + 30 + 10)
    expect(app.devices).toEqual({ desktop: 90, mobile: 60, other: 10 })
  })

  it('is unknown when no app events were seen', () => {
    const { app } = build([{ type: 'add_reaction', time: at(2025, 1, 1, 1), emojiName: '🔥' }]).finishYear(2025).stats
    expect(app).toEqual({ opens: null, busiestOpenHour: null, sessionMinutes: null, devices: null })
  })
})

describe('reactions and community', () => {
  const events: ActivityEvent[] = [
    { type: 'add_reaction', time: at(2025, 1, 1, 1), emojiName: '🔥' },
    { type: 'add_reaction', time: at(2025, 1, 2, 1), emojiName: '🔥' },
    { type: 'add_reaction', time: at(2025, 1, 3, 1), emojiName: 'pepe' },
    { type: 'guild_joined', time: at(2025, 2, 1, 1) },
    { type: 'guild_joined', time: at(2024, 2, 1, 1) },
    { type: 'application_command_used', time: at(2025, 2, 1, 1) },
    { type: 'message_edited', time: at(2025, 2, 1, 1) },
  ]

  it('ranks reactions and formats custom emoji', () => {
    const { reactions } = build(events).finishYear(2025).stats
    expect(reactions).toEqual({
      count: 3,
      top: [
        { value: '🔥', label: '🔥', count: 2, custom: false },
        { value: ':pepe:', label: ':pepe:', count: 1, custom: true },
      ],
    })
  })

  it('keeps only the top five reactions', () => {
    const many = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((name): ActivityEvent => ({ type: 'add_reaction', time: at(2025, 1, 1, 1), emojiName: name }))
    expect(build(many).finishYear(2025).stats.reactions?.top).toHaveLength(5)
  })

  it('counts community events per year and copies serversNow', () => {
    expect(build(events).finishYear(2025).stats.community).toEqual({ serversJoined: 1, slashCommands: 1, messagesEdited: 1, serversNow: 4 })
    expect(build(events, undefined, null).finishYear(2025).stats.community.serversNow).toBeNull()
  })
})

describe('unknown versus zero', () => {
  it('is null for types that never occur in the stream', () => {
    const { stats, voiceMinutesByChannel, voiceSplit } = build([{ type: 'app_opened', time: at(2025, 1, 1, 1) }], ['app_opened']).finishYear(2025)
    expect(stats.community.messagesEdited).toBeNull()
    expect(stats.community.serversJoined).toBeNull()
    expect(stats.community.slashCommands).toBeNull()
    expect(stats.reactions).toBeNull()
    expect(stats.voice).toBeNull()
    expect(voiceMinutesByChannel).toBeNull()
    expect(voiceSplit).toBeNull()
  })

  it('is zero in a year without a type that was seen in another year', () => {
    const accumulator = build([
      { type: 'message_edited', time: at(2024, 1, 1, 1) },
      { type: 'app_opened', time: at(2025, 1, 1, 1) },
    ])
    expect(accumulator.finishYear(2025).stats.community.messagesEdited).toBe(0)
    expect(accumulator.finishYear(2024).stats.community.messagesEdited).toBe(1)
  })
})

describe('private counters', () => {
  const events: ActivityEvent[] = [
    { type: 'notification_clicked', time: at(2025, 1, 1, 1) },
    { type: 'notification_clicked', time: at(2024, 1, 1, 1) },
    { type: 'app_crashed', time: at(2025, 1, 1, 1) },
    { type: 'app_native_crash', time: at(2025, 1, 2, 1) },
    { type: 'login_successful', time: at(2025, 1, 1, 1) },
    { type: 'captcha_served', time: at(2025, 1, 1, 1) },
    { type: 'email_opened', time: at(2025, 1, 1, 1) },
    { type: 'premium_upsell_viewed', time: at(2025, 1, 1, 1) },
    { type: 'message_reported', time: at(2025, 1, 1, 1) },
  ]

  it('counts per year and over all time', () => {
    const accumulator = build(events)
    expect(accumulator.privateCounters(2025)).toEqual({
      notificationClicks: 1, appCrashes: 2, logins: 1, captchas: 1, emailsOpened: 1, nitroUpsells: 1, messagesReported: 1,
    })
    expect(accumulator.privateCounters('all')?.notificationClicks).toBe(2)
  })

  it('is null for unseen types', () => {
    const counters = build([{ type: 'login_successful', time: at(2025, 1, 1, 1) }]).privateCounters(2025)
    expect(counters).toEqual({
      notificationClicks: null, appCrashes: null, logins: 1, captchas: null, emailsOpened: null, nitroUpsells: null, messagesReported: null,
    })
  })
})

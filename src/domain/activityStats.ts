import type { ActivityEvent, ActivityEventType } from '../import/activityEvents'
import { nightMinutes, pairAppSessions, pairVoiceSessions, unionMinutes } from './intervals'
import type { AppEdge, Interval, VoiceEdge } from './intervals'
import type { ActivityStats, ChannelMeta, ConversationSplit, PrivateCounters, RankedEmoji, RankedItem } from './rewind'
import { channelLabel } from './statistics'

export interface ActivityYear { stats: ActivityStats; voiceMinutesByChannel: Map<string, number> | null; voiceSplit: ConversationSplit | null }

export interface ActivityContext {
  seenTypes: Set<string>
  channels: Map<string, ChannelMeta>
  serverNames: Map<string, string>
  serversNow: number | null
}

export interface ActivityAccumulator {
  add(event: ActivityEvent): void
  years(): number[]
  finishYear(year: number): ActivityYear
  privateCounters(year: number | 'all'): PrivateCounters | null
}

const UNICODE_EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u
const DESKTOP = new Set(['windows', 'mac os x', 'macos', 'linux'])
const MOBILE = new Set(['android', 'ios'])

function dayKey(time: number): string {
  const date = new Date(time)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const yearOf = (time: number): number => new Date(time).getFullYear()

function deviceGroup(os?: string): 'desktop' | 'mobile' | 'other' {
  const key = os?.trim().toLowerCase() ?? ''
  return DESKTOP.has(key) ? 'desktop' : MOBILE.has(key) ? 'mobile' : 'other'
}

export function createActivityAccumulator(ctx: ActivityContext): ActivityAccumulator {
  const voiceEdges: VoiceEdge[] = []
  const appEdges: AppEdge[] = []
  const counts = new Map<ActivityEventType, Map<number, number>>()
  const openHours = new Map<number, number[]>()
  const reactions = new Map<number, Map<string, number>>()
  const yearsSeen = new Set<number>()
  let voiceCache: Interval[] | null = null
  let appCache: Interval[] | null = null

  const bump = (type: ActivityEventType, year: number) => {
    const perYear = counts.get(type) ?? new Map<number, number>()
    perYear.set(year, (perYear.get(year) ?? 0) + 1)
    counts.set(type, perYear)
  }
  const seen = (...types: string[]) => types.some((type) => ctx.seenTypes.has(type))

  const add = (event: ActivityEvent) => {
    const year = yearOf(event.time)
    yearsSeen.add(year)
    switch (event.type) {
      case 'join_voice_channel':
      case 'leave_voice_channel':
        if (!event.channelId) return
        voiceEdges.push({ join: event.type === 'join_voice_channel', time: event.time, channelId: event.channelId, guildId: event.guildId, duration: event.duration })
        voiceCache = null
        return
      case 'session_start':
      case 'session_end':
        appEdges.push({ start: event.type === 'session_start', time: event.time, os: event.os })
        appCache = null
        return
      case 'app_opened': {
        const hours = openHours.get(year) ?? Array.from({ length: 24 }, () => 0)
        hours[new Date(event.time).getHours()] += 1
        openHours.set(year, hours)
        bump(event.type, year)
        return
      }
      case 'add_reaction': {
        if (!event.emojiName) return
        const perYear = reactions.get(year) ?? new Map<string, number>()
        perYear.set(event.emojiName, (perYear.get(event.emojiName) ?? 0) + 1)
        reactions.set(year, perYear)
        return
      }
      default:
        bump(event.type, year)
    }
  }

  const voiceSessions = (): Interval[] => (voiceCache ??= pairVoiceSessions(voiceEdges))
  const appSessions = (): Interval[] => (appCache ??= pairAppSessions(appEdges))
  const countIn = (type: ActivityEventType, year: number | 'all'): number => {
    const perYear = counts.get(type)
    if (!perYear) return 0
    if (year === 'all') return [...perYear.values()].reduce((sum, value) => sum + value, 0)
    return perYear.get(year) ?? 0
  }
  const countOrNull = (types: ActivityEventType[], year: number | 'all'): number | null =>
    seen(...types) ? types.reduce((sum, type) => sum + countIn(type, year), 0) : null

  const placeFor = (session: Interval): { id: string; label: string; kind: RankedItem['kind'] } => {
    const channel = session.channelId ? ctx.channels.get(session.channelId) : undefined
    const guildId = session.guildId ?? channel?.guildId
    if (guildId) {
      const label = ctx.serverNames.get(guildId) ?? channel?.guildName ?? `Server • ${guildId.slice(-4)}`
      return { id: guildId, label, kind: 'guild' }
    }
    const id = session.channelId ?? 'unknown'
    return { id, label: channelLabel(channel, id), kind: channel?.type ?? 'unknown' }
  }

  const voiceFor = (year: number): { voice: ActivityStats['voice']; byChannel: Map<string, number> | null; split: ConversationSplit | null } => {
    if (!seen('join_voice_channel', 'leave_voice_channel')) return { voice: null, byChannel: null, split: null }
    const sessions = voiceSessions().filter((session) => yearOf(session.start) === year)
    const byChannel = new Map<string, number>()
    const places = new Map<string, RankedItem>()
    const split = { servers: 0, dms: 0, groups: 0 }
    const days = new Set<string>()
    let minutes = 0
    let night = 0
    let longest: { minutes: number; date: string; start: number } | null = null
    for (const session of sessions) {
      const length = (session.end - session.start) / 60_000
      minutes += length
      night += nightMinutes(session)
      days.add(dayKey(session.start))
      if (session.channelId) byChannel.set(session.channelId, (byChannel.get(session.channelId) ?? 0) + length)
      if (!longest || length > longest.minutes) longest = { minutes: length, date: dayKey(session.start), start: session.start }
      const place = placeFor(session)
      if (place.kind === 'guild') split.servers += length
      if (place.kind === 'dm') split.dms += length
      if (place.kind === 'group') split.groups += length
      const current = places.get(place.id) ?? { id: place.id, label: place.label, count: 0, kind: place.kind }
      current.count += length
      places.set(place.id, current)
    }
    const topPlaces = [...places.values()]
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'sk') || a.id.localeCompare(b.id))
      .slice(0, 3)
    return {
      voice: {
        minutes,
        days: days.size,
        longest: longest ? { minutes: longest.minutes, date: longest.date } : null,
        nightShare: minutes > 0 ? night / minutes : 0,
        topPlaces,
      },
      byChannel,
      split: minutes > 0 ? { servers: split.servers / minutes, dms: split.dms / minutes, groups: split.groups / minutes } : null,
    }
  }

  const appFor = (year: number): ActivityStats['app'] => {
    const sessions = seen('session_start', 'session_end') ? appSessions().filter((session) => yearOf(session.start) === year) : null
    let devices: { desktop: number; mobile: number; other: number } | null = null
    if (sessions) {
      devices = { desktop: 0, mobile: 0, other: 0 }
      for (const session of sessions) devices[deviceGroup(session.os)] += (session.end - session.start) / 60_000
    }
    const hours = openHours.get(year)
    const peak = hours?.reduce((best, count, hour) => count > hours[best] ? hour : best, 0)
    return {
      opens: seen('app_opened') ? countIn('app_opened', year) : null,
      busiestOpenHour: hours && peak !== undefined && hours[peak] > 0 ? peak : null,
      sessionMinutes: sessions ? unionMinutes(sessions) : null,
      devices,
    }
  }

  const reactionsFor = (year: number): ActivityStats['reactions'] => {
    if (!seen('add_reaction')) return null
    const perYear = reactions.get(year) ?? new Map<string, number>()
    const ranked: RankedEmoji[] = [...perYear].map(([name, count]) => {
      const custom = !UNICODE_EMOJI.test(name)
      const value = custom ? `:${name}:` : name
      return { value, label: value, count, custom }
    })
    ranked.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    return { count: ranked.reduce((sum, item) => sum + item.count, 0), top: ranked.slice(0, 5) }
  }

  const finishYear = (year: number): ActivityYear => {
    const { voice, byChannel, split } = voiceFor(year)
    return {
      stats: {
        voice,
        app: appFor(year),
        reactions: reactionsFor(year),
        community: {
          serversJoined: countOrNull(['guild_joined'], year),
          slashCommands: countOrNull(['application_command_used'], year),
          messagesEdited: countOrNull(['message_edited'], year),
          serversNow: ctx.serversNow,
        },
      },
      voiceMinutesByChannel: byChannel,
      voiceSplit: split,
    }
  }

  const privateCounters = (year: number | 'all'): PrivateCounters => ({
    notificationClicks: countOrNull(['notification_clicked'], year),
    appCrashes: countOrNull(['app_crashed', 'app_native_crash'], year),
    logins: countOrNull(['login_successful'], year),
    captchas: countOrNull(['captcha_served'], year),
    emailsOpened: countOrNull(['email_opened'], year),
    nitroUpsells: countOrNull(['premium_upsell_viewed'], year),
    messagesReported: countOrNull(['message_reported'], year),
  })

  return { add, years: () => [...yearsSeen], finishYear, privateCounters }
}

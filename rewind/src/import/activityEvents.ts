import { createLineSplitter } from './lineStream'
import type { PackageEntry, ProgressCallback } from './packageTypes'

const WANTED_TYPES = [
  'join_voice_channel', 'leave_voice_channel', 'session_start', 'session_end', 'app_opened', 'add_reaction',
  'guild_joined', 'application_command_used', 'message_edited', 'notification_clicked', 'app_crashed',
  'app_native_crash', 'login_successful', 'captcha_served', 'email_opened', 'premium_upsell_viewed', 'message_reported',
] as const

export type ActivityEventType = typeof WANTED_TYPES[number]

export interface ActivityEvent {
  type: ActivityEventType
  time: number
  guildId?: string
  channelId?: string
  emojiName?: string
  os?: string
  duration?: number
}

const wanted = new Set<string>(WANTED_TYPES)
const TYPE_PATTERN = /"event_type"\s*:\s*"([^"]*)"/
const PROGRESS_STEP = 1024 * 1024

const idString = (value: unknown): string | undefined =>
  typeof value === 'string' && value ? value : typeof value === 'number' ? String(value) : undefined

function parseTime(value: unknown): number {
  if (typeof value !== 'string') return Number.NaN
  const unwrapped = value.trim().replace(/^"+|"+$/g, '').replace(/^\\"|\\"$/g, '')
  return Date.parse(unwrapped)
}

export function parseActivityLine(line: string): ActivityEvent | 'skip' | 'invalid' {
  const text = line.charCodeAt(0) === 0xfeff ? line.slice(1) : line
  const type = TYPE_PATTERN.exec(text)?.[1]
  if (type && !wanted.has(type)) return 'skip'
  let record: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(text)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return 'invalid'
    record = parsed as Record<string, unknown>
  } catch {
    return 'invalid'
  }
  const recordType = record.event_type
  if (typeof recordType !== 'string') return 'invalid'
  if (!wanted.has(recordType)) return 'skip'
  const time = parseTime(record.timestamp)
  if (Number.isNaN(time)) return 'invalid'
  const channelId = idString(record.channel_id)
  const emojiName = typeof record.emoji_name === 'string' && record.emoji_name ? record.emoji_name : undefined
  if ((recordType === 'join_voice_channel' || recordType === 'leave_voice_channel') && !channelId) return 'invalid'
  if (recordType === 'add_reaction' && !emojiName) return 'invalid'
  const event: ActivityEvent = { type: recordType as ActivityEventType, time }
  const guildId = idString(record.guild_id)
  if (guildId) event.guildId = guildId
  if (channelId) event.channelId = channelId
  if (emojiName) event.emojiName = emojiName
  if (recordType === 'leave_voice_channel' && typeof record.duration === 'number' && Number.isFinite(record.duration) && record.duration > 0) event.duration = record.duration
  if (typeof record.os === 'string' && record.os) event.os = record.os
  return event
}

export async function readActivityStream(
  entries: PackageEntry[],
  onEvent: (event: ActivityEvent) => void,
  onProgress?: ProgressCallback,
): Promise<{ seenTypes: Set<string>; invalid: Map<string, number> }> {
  const seenTypes = new Set<string>()
  const invalid = new Map<string, number>()
  const total = entries.every((entry) => entry.size !== undefined) ? entries.reduce((sum, entry) => sum + (entry.size ?? 0), 0) : 0
  let read = 0
  let lastReported = -Infinity
  const report = (force = false) => {
    if (!onProgress) return
    if (!force && read - lastReported < PROGRESS_STEP) return
    lastReported = read
    onProgress({ stage: 'activity', current: read, total })
  }
  report(true)

  const handleLine = (line: string) => {
    const result = parseActivityLine(line)
    if (result === 'skip') return
    if (result === 'invalid') {
      const type = TYPE_PATTERN.exec(line)?.[1] ?? 'unknown'
      invalid.set(type, (invalid.get(type) ?? 0) + 1)
      return
    }
    seenTypes.add(result.type)
    onEvent(result)
  }

  for (const entry of entries) {
    const splitter = createLineSplitter(handleLine)
    // Uncompressed bytes are not known per chunk, so scale chars read to the entry size when it is known.
    let entryChars = 0
    const onText = (chunk: string) => {
      splitter.push(chunk)
      entryChars += chunk.length
      read += chunk.length
      report()
    }
    if (entry.stream) await entry.stream(onText)
    else onText(await entry.text())
    splitter.end()
    if (entry.size !== undefined) read += Math.max(0, entry.size - entryChars)
    report()
  }
  report(true)
  return { seenTypes, invalid }
}

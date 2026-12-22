import { createActivityAccumulator } from '../domain/activityStats'
import type { ActivityAccumulator } from '../domain/activityStats'
import { dmNameFromIndex } from '../domain/people'
import { buildPrivateInsights, findAdTraits, hasAdsFolder } from '../domain/privateInsights'
import { createStatsAccumulator } from '../domain/statistics'
import type { StatsAccumulator } from '../domain/statistics'
import type { AnalysisResult, ChannelMeta, Profile, RewindMessage } from '../domain/rewind'
import { readActivityStream } from './activityEvents'
import { parseMessagesCsv } from './csvMessages'
import { locatePackage, parseJsonText } from './locate'
import { PackageError } from './packageTypes'
import type { PackageEntry, ProgressCallback, TranscriptMessage } from './packageTypes'

type UnknownRecord = Record<string, unknown>

const asRecord = (value: unknown): UnknownRecord => typeof value === 'object' && value !== null ? value as UnknownRecord : {}
const asString = (value: unknown, fallback = ''): string => typeof value === 'string' || typeof value === 'number' ? String(value) : fallback
const firstString = (record: UnknownRecord, keys: string[], fallback = ''): string => {
  for (const key of keys) if (record[key] !== undefined && record[key] !== null) return asString(record[key], fallback)
  return fallback
}

function attachmentList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  return asString(value).trim().split(/\s+/).filter(Boolean)
}

function normalizeTimestamp(value: string): string {
  const iso = value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')
  return /(Z|[+-]\d{2}(:?\d{2})?)$/i.test(iso.slice(10)) ? iso : `${iso}Z`
}

function normalizeMessage(value: unknown, index: number): TranscriptMessage {
  const record = Object.fromEntries(Object.entries(asRecord(value)).map(([key, item]) => [key.toLowerCase(), item]))
  return {
    id: firstString(record, ['id'], String(index)),
    timestamp: normalizeTimestamp(firstString(record, ['timestamp'])),
    contents: firstString(record, ['contents']),
    attachments: attachmentList(record.attachments),
  }
}

function parseJson(value: string): unknown {
  try { return parseJsonText(value) } catch { throw new PackageError('INVALID_PACKAGE') }
}

function parseOptionalJson(value: string, warnings: string[], label: string): unknown {
  try { return parseJsonText(value) } catch {
    warnings.push(`${label} could not be read; continuing without it.`)
    return null
  }
}

async function parseOptionalEntry(entry: PackageEntry, warnings: string[], label: string): Promise<unknown> {
  try { return parseJsonText(await entry.text()) } catch {
    warnings.push(`${label} could not be read; continuing without it.`)
    return null
  }
}

const GUILD_CHANNEL_TYPES = new Set(['GUILD_TEXT', 'GUILD_VOICE', 'GUILD_ANNOUNCEMENT', 'PUBLIC_THREAD', 'ANNOUNCEMENT_THREAD', 'PRIVATE_THREAD'])

function channelKind(value: unknown): ChannelMeta['type'] {
  if (value === 0 || value === '0' || value === 2 || value === '2') return 'guild'
  if (value === 1 || value === '1') return 'dm'
  if (value === 3 || value === '3') return 'group'
  const name = typeof value === 'string' ? value.trim().toUpperCase() : ''
  if (GUILD_CHANNEL_TYPES.has(name)) return 'guild'
  if (name === 'DM') return 'dm'
  if (name === 'GROUP_DM') return 'group'
  return 'unknown'
}

function avatarDataUrl(bytes: Uint8Array, path: string): string {
  const extension = path.split('.').pop()?.toLowerCase()
  const mime = extension === 'gif' ? 'image/gif' : extension === 'webp' ? 'image/webp' : extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : 'image/png'
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000))
  }
  return `data:${mime};base64,${btoa(binary)}`
}

export async function parsePackage(entries: PackageEntry[], onProgress?: ProgressCallback): Promise<AnalysisResult> {
  const uniqueEntries = [...new Map(entries.map((entry) => [entry.path.toLowerCase(), entry])).values()]
  const warnings: string[] = []

  const byPath = new Map(uniqueEntries.map((entry) => [entry.path, entry]))
  const layout = locatePackage(uniqueEntries.map((entry) => entry.path))
  const hasActivity = layout.activity.shards.length > 0
  const report: ProgressCallback = (progress) => onProgress?.({ ...progress, hasActivity })
  report({ stage: 'metadata', current: 0, total: uniqueEntries.length })
  const locate = (path?: string): PackageEntry | undefined => (path ? byPath.get(path) : undefined)

  const userEntry = locate(layout.user)
  const rawUser = userEntry ? asRecord(parseOptionalJson(await userEntry.text(), warnings, 'Profil')) : {}
  if (!userEntry) warnings.push('This package has no profile; using a neutral name.')
  const userList = Array.isArray(rawUser.users) ? rawUser.users : []
  const relationships = [...(Array.isArray(rawUser.relationships) ? rawUser.relationships : []), ...userList]
  const relationshipNames = new Map<string, string>()
  for (const relationship of relationships) {
    const record = asRecord(relationship)
    const related = asRecord(record.user)
    const id = firstString(related, ['id']) || firstString(record, ['user_id', 'id'])
    const name = firstString(related, ['global_name', 'nickname', 'username']) || firstString(record, ['nickname'])
    if (id && name) relationshipNames.set(id, name)
  }

  const ownId = firstString(rawUser, ['id'], 'local-user')
  const profile: Profile = {
    id: ownId,
    username: firstString(rawUser, ['username'], 'pouzivatel'),
    displayName: firstString(rawUser, ['global_name', 'display_name', 'username'], 'Discord user'),
  }
  const avatarEntry = locate(layout.avatar)
  if (avatarEntry) profile.avatarDataUrl = avatarDataUrl(await avatarEntry.bytes(), avatarEntry.path)

  const channelIndexEntry = locate(layout.messagesIndex)
  const channelIndex = channelIndexEntry ? asRecord(parseOptionalJson(await channelIndexEntry.text(), warnings, 'Channel index')) : {}
  const channels = new Map<string, ChannelMeta>()
  for (const [id, files] of layout.channels) {
    const entry = locate(files.channel)
    if (!entry) continue
    const raw = asRecord(parseOptionalJson(await entry.text(), warnings, `Channel ${id}`))
    const guild = asRecord(raw.guild)
    const recipients = Array.isArray(raw.recipients) ? raw.recipients.map((item) => asString(isRecord(item) ? asRecord(item).id : item)).filter((item) => item && item !== ownId) : []
    const fallbackName = firstString(asRecord(channelIndex), [`c${id}`, id])
    channels.set(id, {
      id,
      name: firstString(raw, ['name'], fallbackName || undefined),
      guildId: firstString(guild, ['id']) || firstString(raw, ['guild_id']) || undefined,
      guildName: firstString(guild, ['name']) || firstString(raw, ['guild_name']) || undefined,
      type: channelKind(raw.type),
      recipients,
      recipientNames: recipients.map((recipient) => relationshipNames.get(recipient)).filter((name): name is string => Boolean(name)),
    })
  }

  const personNames = new Map(relationshipNames)
  for (const channel of channels.values()) {
    if (channel.type !== 'dm' || channel.recipients.length !== 1 || personNames.has(channel.recipients[0])) continue
    const label = firstString(channelIndex, [`c${channel.id}`, channel.id])
    const name = label ? dmNameFromIndex(label) : null
    if (name) personNames.set(channel.recipients[0], name)
  }

  const accumulators = new Map<number, StatsAccumulator>()
  const transcripts = [...layout.channels].flatMap(([channelId, files]) => {
    const entry = locate(files.transcript)
    return entry ? [{ channelId, entry }] : []
  })
  const firstYearByChannel = new Map<string, number>()
  const firstYearByGuild = new Map<string, number>()
  let completed = 0
  for (const { channelId, entry } of transcripts) {
    try {
      const text = await entry.text()
      const parsed: unknown[] = entry.path.toLowerCase().endsWith('.csv')
        ? parseMessagesCsv(text)
        : (() => {
            const json = parseJson(text)
            if (!Array.isArray(json)) throw new PackageError('INVALID_PACKAGE')
            return json.map(normalizeMessage)
          })()
      for (const raw of parsed) {
        const normalized = asRecord(raw)
        const timestamp = normalizeTimestamp(firstString(normalized, ['timestamp']))
        const date = new Date(timestamp)
        if (Number.isNaN(date.getTime())) continue
        const year = date.getFullYear()
        const message: RewindMessage = {
          id: firstString(normalized, ['id']),
          timestamp,
          contents: firstString(normalized, ['contents']),
          attachments: attachmentList(normalized.attachments),
          channelId,
        }
        if (!channels.has(channelId)) {
          const fallbackName = firstString(channelIndex, [`c${channelId}`, channelId])
          channels.set(channelId, { id: channelId, name: fallbackName || undefined, type: 'unknown', recipients: [] })
        }
        if (year < (firstYearByChannel.get(channelId) ?? Infinity)) firstYearByChannel.set(channelId, year)
        const guildId = channels.get(channelId)?.guildId
        if (guildId && year < (firstYearByGuild.get(guildId) ?? Infinity)) firstYearByGuild.set(guildId, year)
        const accumulator = accumulators.get(year) ?? createStatsAccumulator(profile, year)
        accumulator.add(message, channels.get(channelId))
        accumulators.set(year, accumulator)
      }
    } catch (error) {
      if (error instanceof PackageError) throw error
      throw new PackageError('INVALID_PACKAGE')
    }
    completed += 1
    report({ stage: 'messages', current: completed, total: transcripts.length })
  }

  const serverNames = new Map<string, string>()
  let serversNow: number | null = null
  const serversEntry = locate(layout.serversIndex)
  if (serversEntry) {
    const index = await parseOptionalEntry(serversEntry, warnings, 'Server index')
    if (isRecord(index) && !Array.isArray(index)) {
      const record = asRecord(index)
      serversNow = Object.keys(record).length
      for (const [id, name] of Object.entries(record)) if (typeof name === 'string' && name) serverNames.set(id, name)
    }
  }
  for (const path of layout.guilds) {
    const entry = locate(path)
    if (!entry) continue
    const guild = asRecord(await parseOptionalEntry(entry, warnings, 'Server file'))
    const id = firstString(guild, ['id'])
    const name = firstString(guild, ['name'])
    if (id && name && !serverNames.has(id)) serverNames.set(id, name)
  }

  const shardEntries = layout.activity.shards.flatMap((path) => { const entry = locate(path); return entry ? [entry] : [] })
  let activity: ActivityAccumulator | null = null
  if (shardEntries.length > 0) {
    const seenTypes = new Set<string>()
    const candidate = createActivityAccumulator({ seenTypes, channels, serverNames, serversNow })
    try {
      const read = await readActivityStream(shardEntries, (event) => candidate.add(event), report)
      for (const type of read.seenTypes) seenTypes.add(type)
      for (const [type, count] of read.invalid) warnings.push(`${count} ${type} events could not be read.`)
      activity = candidate
    } catch {
      warnings.push('Activity data could not be read; the recap continues without it.')
    }
  }
  if (layout.activity.ignoredFolders.length > 0 && activity === null) {
    warnings.push(`Activity found in ${layout.activity.ignoredFolders.join(', ')}, which this version does not recognize.`)
  }

  const yearOptions = [...new Set([...accumulators.keys(), ...(activity?.years() ?? [])])].sort((a, b) => b - a)
  if (yearOptions.length === 0) throw new PackageError('EMPTY_PACKAGE')
  const years = Object.fromEntries(yearOptions.map((year) => {
    const accumulator = accumulators.get(year) ?? createStatsAccumulator(profile, year)
    return [year, accumulator.finish({ firstYearByChannel, firstYearByGuild, personNames, channels, activity: activity?.finishYear(year) ?? null })]
  }))

  let payments: unknown[] | null = null
  const paymentsEntry = locate(layout.payments)
  if (paymentsEntry) {
    try {
      const parsed = parseJsonText(await paymentsEntry.text())
      const records = Array.isArray(parsed) ? parsed : asRecord(parsed).records
      if (Array.isArray(records)) payments = records
    } catch { warnings.push('Payments could not be read.') }
  }
  const adFiles: { path: string; json: unknown }[] = []
  for (const adEntry of uniqueEntries) {
    if (!adEntry.path.toLowerCase().endsWith('.json') || !hasAdsFolder(adEntry.path)) continue
    try { adFiles.push({ path: adEntry.path, json: parseJsonText(await adEntry.text()) }) } catch { /* optional data */ }
  }
  const privateInsights = buildPrivateInsights({
    user: rawUser,
    payments,
    years: yearOptions,
    counters: (year) => activity?.privateCounters(year) ?? null,
    adTraits: findAdTraits(adFiles),
  })
  report({ stage: 'summary', current: 1, total: 1 })
  return { profile, years, yearOptions, warnings, source: 'package', activityStream: activity ? layout.activity.stream : null, privateInsights }
}

function isRecord(value: unknown): boolean {
  return typeof value === 'object' && value !== null
}

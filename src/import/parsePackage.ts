import { createStatsAccumulator } from '../domain/statistics'
import type { StatsAccumulator } from '../domain/statistics'
import type { AnalysisResult, ChannelMeta, Profile, RewindMessage } from '../domain/rewind'
import { parseMessagesCsv } from './csvMessages'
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
  return value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')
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
  try { return JSON.parse(value) } catch { throw new PackageError('INVALID_PACKAGE') }
}

function parseOptionalJson(value: string, warnings: string[], label: string): unknown {
  try { return JSON.parse(value) } catch {
    warnings.push(`${label} could not be read; continuing without it.`)
    return null
  }
}

function channelKind(value: unknown): ChannelMeta['type'] {
  if (value === 0 || value === '0' || value === 2 || value === '2') return 'guild'
  if (value === 1 || value === '1') return 'dm'
  if (value === 3 || value === '3') return 'group'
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

function pathIds(path: string, file: 'channel' | 'messages'): RegExpMatchArray | null {
  return path.match(new RegExp(`messages/c?(\\d+)/${file}\\.(?:json|csv)$`, 'i'))
}

export async function parsePackage(entries: PackageEntry[], onProgress?: ProgressCallback): Promise<AnalysisResult> {
  const uniqueEntries = [...new Map(entries.map((entry) => [entry.path.toLowerCase(), entry])).values()]
  const warnings: string[] = []
  onProgress?.({ stage: 'metadata', current: 0, total: uniqueEntries.length })

  const userEntry = uniqueEntries.find((entry) => /account\/user\.json$/i.test(entry.path))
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
  const avatarEntry = uniqueEntries.find((entry) => /account\/avatar\.(?:png|jpe?g|gif|webp)$/i.test(entry.path))
  if (avatarEntry) profile.avatarDataUrl = avatarDataUrl(await avatarEntry.bytes(), avatarEntry.path)

  const channelIndexEntry = uniqueEntries.find((entry) => /messages\/index\.json$/i.test(entry.path))
  const channelIndex = channelIndexEntry ? asRecord(parseOptionalJson(await channelIndexEntry.text(), warnings, 'Channel index')) : {}
  const channels = new Map<string, ChannelMeta>()
  for (const entry of uniqueEntries) {
    const match = pathIds(entry.path, 'channel')
    if (!match) continue
    const id = match[1]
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

  const accumulators = new Map<number, StatsAccumulator>()
  const transcripts = uniqueEntries.filter((entry) => pathIds(entry.path, 'messages'))
  let completed = 0
  for (const entry of transcripts) {
    const channelId = pathIds(entry.path, 'messages')?.[1]
    if (!channelId) continue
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
        const accumulator = accumulators.get(year) ?? createStatsAccumulator(profile, year)
        accumulator.add(message, channels.get(channelId))
        accumulators.set(year, accumulator)
      }
    } catch (error) {
      if (error instanceof PackageError) throw error
      throw new PackageError('INVALID_PACKAGE')
    }
    completed += 1
    onProgress?.({ stage: 'messages', current: completed, total: transcripts.length })
  }

  if (accumulators.size === 0) throw new PackageError('EMPTY_PACKAGE')
  const yearOptions = [...accumulators.keys()].sort((a, b) => b - a)
  const years = Object.fromEntries(yearOptions.map((year) => [year, accumulators.get(year)!.finish()]))
  onProgress?.({ stage: 'summary', current: 1, total: 1 })
  return { profile, years, yearOptions, warnings, source: 'package' }
}

function isRecord(value: unknown): boolean {
  return typeof value === 'object' && value !== null
}

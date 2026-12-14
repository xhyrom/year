export interface Interval { start: number; end: number; channelId?: string; guildId?: string; os?: string }

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

export interface VoiceEdge { join: boolean; time: number; channelId: string; guildId?: string }
export interface AppEdge { start: boolean; time: number; os?: string }

export function pairVoiceSessions(edges: VoiceEdge[]): Interval[] {
  const joins = edges.filter((edge) => edge.join).sort((a, b) => a.time - b.time)
  const leavesByChannel = new Map<string, number[]>()
  for (const edge of edges.filter((item) => !item.join).sort((a, b) => a.time - b.time)) {
    const list = leavesByChannel.get(edge.channelId) ?? []
    list.push(edge.time)
    leavesByChannel.set(edge.channelId, list)
  }
  const cursors = new Map<string, number>()
  const sessions: Interval[] = []
  let acceptedEnd = -Infinity
  for (const join of joins) {
    if (join.time < acceptedEnd) continue
    const leaves = leavesByChannel.get(join.channelId) ?? []
    let cursor = cursors.get(join.channelId) ?? 0
    while (cursor < leaves.length && leaves[cursor] <= join.time) cursor += 1
    cursors.set(join.channelId, cursor)
    const end = leaves[cursor]
    if (end === undefined || end - join.time > DAY) continue
    sessions.push({ start: join.time, end, channelId: join.channelId, ...(join.guildId ? { guildId: join.guildId } : {}) })
    acceptedEnd = end
  }
  return sessions
}

export function pairAppSessions(edges: AppEdge[]): Interval[] {
  const ordered = [...edges].sort((a, b) => a.time - b.time || Number(b.start) - Number(a.start))
  const pending: AppEdge[] = []
  const sessions: Interval[] = []
  for (const edge of ordered) {
    if (edge.start) { pending.push(edge); continue }
    while (pending.length > 0 && edge.time - pending[0].time > DAY) pending.shift()
    const start = pending.shift()
    if (!start) continue
    sessions.push({ start: start.time, end: edge.time, ...(start.os ? { os: start.os } : {}) })
  }
  return sessions
}

export function unionMinutes(intervals: Interval[]): number {
  let total = 0
  let currentStart = Number.NaN
  let currentEnd = Number.NaN
  for (const { start, end } of [...intervals].sort((a, b) => a.start - b.start)) {
    if (Number.isNaN(currentEnd) || start > currentEnd) {
      if (!Number.isNaN(currentEnd)) total += currentEnd - currentStart
      currentStart = start
      currentEnd = end
    } else {
      currentEnd = Math.max(currentEnd, end)
    }
  }
  if (!Number.isNaN(currentEnd)) total += currentEnd - currentStart
  return total / MINUTE
}

const overlap = (start: number, end: number, from: number, to: number): number => Math.max(0, Math.min(end, to) - Math.max(start, from))

// Local time 22:00–05:59 counts as night.
export function nightMinutes({ start, end }: Interval): number {
  const first = new Date(start)
  let total = 0
  let year = first.getFullYear()
  let month = first.getMonth()
  let day = first.getDate()
  let dayStart = new Date(year, month, day).getTime()
  while (dayStart < end) {
    const next = new Date(year, month, day + 1)
    total += overlap(start, end, dayStart, new Date(year, month, day, 6).getTime())
    total += overlap(start, end, new Date(year, month, day, 22).getTime(), next.getTime())
    year = next.getFullYear()
    month = next.getMonth()
    day = next.getDate()
    dayStart = next.getTime()
  }
  return total / MINUTE
}

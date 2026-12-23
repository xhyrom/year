export interface Interval { start: number; end: number; channelId?: string; guildId?: string; os?: string }

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

export interface VoiceEdge { join: boolean; time: number; channelId: string; guildId?: string; duration?: number }
export interface AppEdge { start: boolean; time: number; os?: string }

const sessionFor = (edge: VoiceEdge, start: number, end: number): Interval =>
  ({ start, end, channelId: edge.channelId, ...(edge.guildId ? { guildId: edge.guildId } : {}) })

const hasDuration = (edge: VoiceEdge): boolean => typeof edge.duration === 'number' && Number.isFinite(edge.duration) && edge.duration > 0

export function pairVoiceSessions(edges: VoiceEdge[]): Interval[] {
  const joins = edges.filter((edge) => edge.join).sort((a, b) => a.time - b.time)
  const sortedLeaves = edges.filter((edge) => !edge.join).sort((a, b) => a.time - b.time)
  const leavesByChannel = new Map<string, VoiceEdge[]>()
  for (const edge of sortedLeaves) {
    const list = leavesByChannel.get(edge.channelId) ?? []
    list.push(edge)
    leavesByChannel.set(edge.channelId, list)
  }
  // A leave's own duration is more reliable than join/leave pairing, so those sessions are placed first.
  const durationSessions = sortedLeaves.filter(hasDuration).map((leave) => sessionFor(leave, leave.time - Math.min(leave.duration as number, DAY), leave.time))
  const covered = (time: number) => durationSessions.some((session) => time >= session.start && time <= session.end)
  const cursors = new Map<string, number>()
  const paired: Interval[] = []
  let acceptedEnd = -Infinity
  for (const join of joins) {
    if (join.time < acceptedEnd || covered(join.time)) continue
    const leaves = leavesByChannel.get(join.channelId) ?? []
    let cursor = cursors.get(join.channelId) ?? 0
    while (cursor < leaves.length && leaves[cursor].time < join.time) cursor += 1
    cursors.set(join.channelId, cursor)
    const leave = leaves[cursor]
    if (leave === undefined || hasDuration(leave) || leave.time - join.time > DAY) continue
    paired.push(sessionFor(join, join.time, leave.time))
    acceptedEnd = leave.time
  }
  // Keep the total a union: clip each session to start after everything accepted before it.
  const sessions: Interval[] = []
  let end = -Infinity
  for (const session of [...durationSessions, ...paired].sort((a, b) => a.start - b.start || a.end - b.end)) {
    const start = Math.max(session.start, end)
    if (session.end < start || (start > session.start && session.end === start)) continue
    sessions.push({ ...session, start })
    end = Math.max(end, session.end)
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

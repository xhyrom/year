const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const wholeFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const tenthsFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long' })

export function messageWord(count: number): 'message' | 'messages' {
  return new Intl.PluralRules('en-GB').select(count) === 'one' ? 'message' : 'messages'
}

export function formatStatsDay(date: string): string {
  if (!date) return '—'
  const parsed = new Date(`${date}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? '—' : dayFormat.format(parsed)
}

export function formatStatsMonth(year: number, month: number): string {
  return month >= 0 && month <= 11 ? monthFormat.format(new Date(year, month, 1)) : '—'
}

/** Minutes under an hour as whole minutes; hours with one decimal under 10 h, whole hours otherwise. */
export function formatDuration(minutes: number): string {
  if (minutes < 59.5) return `${wholeFormat.format(minutes)} min`
  const hours = minutes / 60
  return `${(hours < 9.95 ? tenthsFormat : wholeFormat).format(hours)} h`
}

/** A count with its noun: "1 day", "1,204 days". */
export function formatCount(count: number, one: string, many = `${one}s`): string {
  return `${wholeFormat.format(count)} ${count === 1 ? one : many}`
}

/** A 0–1 share as a whole percentage; a share too small to round up is "<1%", not "0%". */
export function formatPercent(share: number): string {
  const percent = Math.round(share * 100)
  return share > 0 && percent === 0 ? '<1%' : `${percent}%`
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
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

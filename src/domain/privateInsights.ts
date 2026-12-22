import type { AdTrait, MoneyTotal, PrivateCounters, PrivateInsights } from './rewind'

type UnknownRecord = Record<string, unknown>

const asRecord = (value: unknown): UnknownRecord => typeof value === 'object' && value !== null && !Array.isArray(value) ? value as UnknownRecord : {}
const asList = (value: unknown): unknown[] => Array.isArray(value) ? value : []
const present = (value: unknown): string | undefined => typeof value === 'string' || typeof value === 'number' ? String(value) : undefined

interface Payment { year: number; currency: string; minor: number }

function completedPayments(raw: unknown[]): Payment[] {
  return raw.flatMap((item) => {
    const record = asRecord(item)
    const date = new Date(String(record.created_at ?? ''))
    const currency = typeof record.currency === 'string' ? record.currency.trim().toUpperCase() : ''
    if (Number(record.status) !== 1 || Number.isNaN(date.getTime()) || !currency) return []
    const minor = Number(record.amount)
    return Number.isFinite(minor) ? [{ year: date.getFullYear(), currency, minor }] : []
  })
}

function totals(payments: Payment[]): MoneyTotal[] {
  const byCurrency = new Map<string, { minor: number; count: number }>()
  for (const payment of payments) {
    const current = byCurrency.get(payment.currency) ?? { minor: 0, count: 0 }
    byCurrency.set(payment.currency, { minor: current.minor + payment.minor, count: current.count + 1 })
  }
  return [...byCurrency].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([currency, { minor, count }]) => ({ currency, amount: Math.round(minor) / 100, count }))
}

function ageSignals(user: UnknownRecord): PrivateInsights['ageSignals'] {
  const assurance = asRecord(user.age_assurance)
  const found: NonNullable<PrivateInsights['ageSignals']> = {}
  const estimated = present(assurance.estimated_age_group)
  const inferred = present(assurance.inferred_age_group)
  const predicted = present(user.predicted_age)
  if (estimated !== undefined) found.estimatedAgeGroup = estimated
  if (inferred !== undefined) found.inferredAgeGroup = inferred
  if (predicted !== undefined) found.predictedAge = predicted
  return Object.keys(found).length > 0 ? found : null
}

function account(user: UnknownRecord): PrivateInsights['account'] {
  if (!Array.isArray(user.relationships) && !Array.isArray(user.connections)) return null
  const types = (type: number, name: string) => asList(user.relationships).filter((item) => {
    const value = asRecord(item).type
    return typeof value === 'string' && Number.isNaN(Number(value)) ? value.trim().toUpperCase() === name : Number(value) === type
  }).length
  const counts = new Map<string, number>()
  for (const item of asList(user.connections)) {
    const type = present(asRecord(item).type) ?? 'unknown'
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }
  const connections = [...counts].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([type, count]) => ({ type, count }))
  return { friends: types(1, 'FRIEND'), blocked: types(2, 'BLOCKED'), connections }
}

export function hasAdsFolder(path: string): boolean {
  return path.split('/').slice(0, -1).some((folder) => folder.toLowerCase() === 'ads')
}

const AD_TRAIT_LABELS: [key: string, label: string][] = [
  ['game_names_clean_l90', 'Games Discord associates with you'],
  ['genre_names_l90', 'Game genres'],
  ['music_and_audio_genre_names', 'Music and audio genres'],
  ['movie_and_tv_genre_names', 'Movie and TV genres'],
  ['primary_platform_l30', 'Main platform'],
  ['age_group', 'Age group used for ads'],
  ['settings_locale', 'Locale'],
]

function traitValues(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value]
  return list.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
}

export function findAdTraits(entries: { path: string; json: unknown }[]): AdTrait[] | null {
  for (const { path, json } of entries) {
    if (!hasAdsFolder(path) || typeof json !== 'object' || json === null || Array.isArray(json)) continue
    const record = json as UnknownRecord
    const traits = AD_TRAIT_LABELS.flatMap(([key, label]) => {
      const values = traitValues(record[key])
      return values.length > 0 ? [{ label, values }] : []
    })
    if (traits.length > 0) return traits
  }
  return null
}

export function buildPrivateInsights(input: {
  user: Record<string, unknown>
  payments: unknown[] | null
  years: number[]
  counters: (year: number | 'all') => PrivateCounters | null
  adTraits: AdTrait[] | null
}): PrivateInsights {
  const payments = completedPayments(input.payments ?? asList(input.user.payments))
  return {
    years: Object.fromEntries(input.years.map((year) => [year, {
      spend: totals(payments.filter((payment) => payment.year === year)),
      counters: input.counters(year),
    }])),
    allTime: { spend: totals(payments), counters: input.counters('all') },
    ageSignals: ageSignals(input.user),
    adTraits: input.adTraits,
    account: account(input.user),
  }
}

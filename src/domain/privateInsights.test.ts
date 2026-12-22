import { describe, expect, it } from 'vitest'
import { buildPrivateInsights, findAdTraits } from './privateInsights'
import type { PrivateCounters } from './rewind'

const counters: PrivateCounters = {
  notificationClicks: 1, appCrashes: null, logins: 2, captchas: null, emailsOpened: null, nitroUpsells: null, messagesReported: null,
}
const base = { user: {}, payments: null, years: [2025, 2024, 2023], counters: () => counters, adTraits: null }
const at = (iso: string) => new Date(iso).toISOString()

describe('buildPrivateInsights spend', () => {
  const payments = [
    { status: 1, amount: 999, currency: 'eur', created_at: new Date(2025, 1, 1, 12).toISOString() },
    { status: 1, amount: 499, currency: 'eur', created_at: new Date(2024, 5, 1, 12).toISOString() },
    { status: 2, amount: 999, currency: 'eur', created_at: new Date(2025, 2, 1, 12).toISOString() },
  ]

  it('sums completed payments per year and overall, skipping failed ones', () => {
    const result = buildPrivateInsights({ ...base, payments })
    expect(result.years[2025].spend).toEqual([{ currency: 'EUR', amount: 9.99, count: 1 }])
    expect(result.years[2024].spend).toEqual([{ currency: 'EUR', amount: 4.99, count: 1 }])
    expect(result.years[2023].spend).toEqual([])
    expect(result.allTime.spend).toEqual([{ currency: 'EUR', amount: 14.98, count: 2 }])
    expect(result.years[2025].counters).toBe(counters)
  })

  it('sorts currencies and prefers payments.json over user.json payments', () => {
    const mixed = [
      { status: 1, amount: 100, currency: 'usd', created_at: at('2025-03-01T10:00:00Z') },
      { status: 1, amount: 100, currency: 'czk', created_at: at('2025-03-01T10:00:00Z') },
    ]
    const result = buildPrivateInsights({ ...base, user: { payments: [{ status: 1, amount: 5, currency: 'gbp', created_at: at('2025-03-01T10:00:00Z') }] }, payments: mixed })
    expect(result.allTime.spend.map((item) => item.currency)).toEqual(['CZK', 'USD'])
    const fallback = buildPrivateInsights({ ...base, user: { payments: [{ status: 1, amount: 500, currency: 'gbp', created_at: at('2025-03-01T10:00:00Z') }] } })
    expect(fallback.allTime.spend).toEqual([{ currency: 'GBP', amount: 5, count: 1 }])
  })
})

describe('buildPrivateInsights age and account', () => {
  it('reads age signals and omits absent keys', () => {
    const result = buildPrivateInsights({ ...base, user: { age_assurance: { estimated_age_group: '25-34' }, predicted_age: 29 } })
    expect(result.ageSignals).toEqual({ estimatedAgeGroup: '25-34', predictedAge: '29' })
    expect(buildPrivateInsights(base).ageSignals).toBeNull()
  })

  it('counts string relationship types', () => {
    const user = { relationships: [{ type: 'FRIEND' }, { type: 'friend' }, { type: 'PENDING_INCOMING' }, { type: 'BLOCKED' }] }
    expect(buildPrivateInsights({ ...base, user }).account).toEqual({ friends: 2, blocked: 1, connections: [] })
  })

  it('counts friends, blocked and connection types without names or ids', () => {
    const user = {
      relationships: [{ id: 'r1', type: 1, user: { username: 'secretfriend' } }, { id: 'r2', type: 1 }, { id: 'r3', type: 2 }],
      connections: [{ type: 'steam', name: 'SecretSteamName', id: '777' }, { type: 'steam', name: 'Other', id: '8' }, { type: 'github', name: 'gh', id: '9' }],
    }
    const result = buildPrivateInsights({ ...base, user })
    expect(result.account).toEqual({ friends: 2, blocked: 1, connections: [{ type: 'github', count: 1 }, { type: 'steam', count: 2 }] })
    const text = JSON.stringify(result)
    for (const secret of ['SecretSteamName', 'secretfriend', '777']) expect(text).not.toContain(secret)
    expect(buildPrivateInsights(base).account).toBeNull()
  })
})

describe('findAdTraits', () => {
  const real = {
    day_pt: '2026-12-01T00:00:00', user_id: '123456789012345678', reg_country_code: 'SK', is_underage: false,
    game_names_clean_l90: ['Factorio', 'Celeste'], genre_names_l90: ['Puzzle'], music_and_audio_genre_names: [],
    movie_and_tv_genre_names: ['Sci-Fi'], primary_platform_l30: 'desktop', age_group: '25-34', settings_locale: 'en-GB',
    third_party_traits: ['tracker-x'],
  }

  it('keeps only allow-listed keys with friendly labels, dropping empty ones', () => {
    expect(findAdTraits([{ path: 'Discord/Ads/traits.json', json: real }])).toEqual([
      { label: 'Games Discord associates with you', values: ['Factorio', 'Celeste'] },
      { label: 'Game genres', values: ['Puzzle'] },
      { label: 'Movie and TV genres', values: ['Sci-Fi'] },
      { label: 'Main platform', values: ['desktop'] },
      { label: 'Age group used for ads', values: ['25-34'] },
      { label: 'Locale', values: ['en-GB'] },
    ])
    const text = JSON.stringify(findAdTraits([{ path: 'Ads/traits.json', json: real }]))
    for (const secret of ['2026-12-01', '123456789012345678', 'SK', 'tracker-x']) expect(text).not.toContain(secret)
  })

  it('matches only a complete ads path segment, case-insensitively', () => {
    for (const folder of ['uploads', 'downloads', 'threads']) {
      expect(findAdTraits([{ path: `Discord/${folder}/traits.json`, json: real }]), folder).toBeNull()
    }
    expect(findAdTraits([{ path: 'Discord/ADS/traits.json', json: { age_group: '18-24' } }])).toEqual([{ label: 'Age group used for ads', values: ['18-24'] }])
  })

  it('returns null for anything else', () => {
    expect(findAdTraits([{ path: 'Messages/t.json', json: real }])).toBeNull()
    expect(findAdTraits([{ path: 'Ads/t.json', json: 5 }])).toBeNull()
    expect(findAdTraits([{ path: 'Ads/t.json', json: ['gaming'] }])).toBeNull()
    expect(findAdTraits([{ path: 'Ads/t.json', json: { user_id: '1', genre_names_l90: [] } }])).toBeNull()
    expect(findAdTraits([])).toBeNull()
  })
})

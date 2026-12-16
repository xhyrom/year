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
  it('reads string arrays and string-valued objects under an ads folder', () => {
    expect(findAdTraits([{ path: 'Discord/Ads/traits.json', json: ['a', 'b', 3] }])).toEqual(['a', 'b'])
    expect(findAdTraits([{ path: 'x/ads/t.json', json: { one: 'a', two: 'b', n: 1 } }])).toEqual(['a', 'b'])
  })
  it('matches only a complete ads path segment, case-insensitively', () => {
    for (const folder of ['uploads', 'downloads', 'threads']) {
      expect(findAdTraits([{ path: `Discord/${folder}/traits.json`, json: ['not-an-ad-trait'] }]), folder).toBeNull()
    }
    expect(findAdTraits([{ path: 'Discord/Ads/traits.json', json: ['gaming'] }])).toEqual(['gaming'])
  })

  it('returns null for anything else', () => {
    expect(findAdTraits([{ path: 'Messages/t.json', json: ['a'] }])).toBeNull()
    expect(findAdTraits([{ path: 'Ads/t.json', json: 5 }])).toBeNull()
    expect(findAdTraits([{ path: 'Ads/t.json', json: [] }])).toBeNull()
    expect(findAdTraits([])).toBeNull()
  })
})

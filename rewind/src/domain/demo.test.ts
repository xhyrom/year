import { describe, expect, it } from 'vitest'
import { createDemoAnalysis } from './demo'
import { deriveArchetype } from './archetypes'
import type { PeriodStats } from './rewind'

// Mima only has a DM, so their score is the baseline the group chat has to beat.
function demoMima(stats: PeriodStats) {
  const dm = stats.topConversations.find((conversation) => conversation.label === 'Mima')!
  return { dmMessages: dm.count, dmVoiceMinutes: 0, mentions: 0, score: dm.count }
}

describe('createDemoAnalysis', () => {
  it('offers deterministic, populated multi-year demo data without raw messages', () => {
    const first = createDemoAnalysis()
    expect(first).toEqual(createDemoAnalysis())
    expect(first.yearOptions.length).toBeGreaterThanOrEqual(2)
    for (const year of first.yearOptions) {
      expect(first.years[year].messageCount).toBeGreaterThan(100)
      expect(first.years[year].topConversations.length).toBeGreaterThan(2)
      expect(first.years[year].hourly.reduce((sum, count) => sum + count, 0)).toBe(first.years[year].messageCount)
    }
    expect(JSON.stringify(first)).not.toContain('"contents"')
  })

  it('shows Nico as the sidekick from the group chat, with a crew, habits and moments', () => {
    const stats = createDemoAnalysis().years[2025]
    expect(stats.people.sidekick).toMatchObject({ label: 'Nico', dmMessages: 0 })
    expect(stats.people.sidekick!.groupMessages).toBeGreaterThan(0)
    expect(stats.people.crews[0]).toMatchObject({ label: 'Weekend Crew', members: ['Nico', 'Sam', 'Ari'], topMention: 'Nico' })
    const { sidekick } = stats.people
    const mima = demoMima(stats)
    const withoutGroup = (person: { dmMessages: number; dmVoiceMinutes: number | null; mentions: number }) => person.dmMessages + (person.dmVoiceMinutes ?? 0) + 3 * person.mentions
    expect(withoutGroup(sidekick!)).toBeLessThan(withoutGroup(mima))
    expect(sidekick!.score).toBeGreaterThan(mima.score)
    expect(stats.habits.questionMessages).toBeGreaterThan(0)
    expect(stats.habits.topDomains.length).toBeGreaterThan(0)
    expect(stats.moments.firstMessage).not.toBeNull()
    expect(stats.moments.peakHour).not.toBeNull()
  })

  it('carries 2025 activity built from synthetic events, and none for 2024', () => {
    const demo = createDemoAnalysis()
    const activity = demo.years[2025].activity!
    expect(demo.activityStream).toBe('analytics')
    expect(activity.voice!.minutes).toBeGreaterThanOrEqual(2_000)
    expect(activity.voice!.minutes).toBeLessThanOrEqual(2_800)
    expect(activity.reactions!.count).toBe(380)
    expect(activity.app.opens).toBe(1_100)
    expect(activity.app.devices!.desktop).toBeGreaterThan(0)
    expect(activity.app.devices!.mobile).toBeGreaterThan(0)
    expect(demo.years[2024].activity).toBeNull()
    expect(deriveArchetype(demo.years[2025]).title).toBe('Night Owl')
  })

  it('has the uneven days of a real year', () => {
    const { daily, messageCount, weekdays, monthly } = createDemoAnalysis().years[2025]
    const counts = daily.map(({ count }) => count)
    const average = messageCount / 365
    expect(Math.max(...counts)).toBeGreaterThan(average * 5)
    // Enough mid-size days for the calendar to use every shade, not one spike over a flat year.
    expect(counts.filter((count) => count > Math.max(...counts) / 4).length).toBeGreaterThan(30)
    expect(365 - counts.filter((count) => count > 0).length).toBeGreaterThan(20)
    expect(Math.max(...monthly)).toBeGreaterThan(Math.min(...monthly) * 1.8)
    const [mon, tue, wed, thu, fri, sat, sun] = weekdays
    expect((fri + sat + sun) / 3).toBeGreaterThan((mon + tue + wed + thu) / 4 * 1.3)
  })

  it('varies how messages are written', () => {
    const { habits } = createDemoAnalysis().years[2025]
    expect(habits.lengthBuckets.slice(0, 4).every((count) => count > 0)).toBe(true)
    expect(habits.capsMessages).toBeGreaterThan(0)
    expect(habits.gifMessages).toBeGreaterThan(0)
  })

  it('reaches the last day of a leap year', () => {
    expect(createDemoAnalysis().years[2024].daily.map(({ date }) => date)).toContain('2024-12-31')
  })

  it('leans clearly towards the night in 2025', () => {
    const { hourly, nightRatio } = createDemoAnalysis().years[2025]
    expect(nightRatio).toBeGreaterThan(0.6)
    expect([22, 23, 0, 1]).toContain(hourly.indexOf(Math.max(...hourly)))
    expect(hourly[15]).toBeGreaterThan(0)
    expect(hourly[5]).toBeLessThan(hourly[23] / 10)
  })

  it('marks every private demo value as demo data', () => {
    const { privateInsights } = createDemoAnalysis()
    const spend = [{ currency: 'EUR', amount: 59.88, count: 12 }]
    expect(privateInsights.years[2025].spend).toEqual(spend)
    expect(privateInsights.years[2024].spend).toEqual([])
    expect(privateInsights.allTime.spend).toEqual(spend)
    expect(Object.values(privateInsights.ageSignals!).every((value) => value.includes('Demo'))).toBe(true)
    expect(privateInsights.adTraits!.flatMap((trait) => trait.values).every((value) => value.startsWith('Demo'))).toBe(true)
    expect(privateInsights.account).toEqual({ friends: 24, blocked: 1, connections: [{ type: 'spotify', count: 1 }, { type: 'steam', count: 1 }] })
    expect(privateInsights.years[2025].counters!.notificationClicks).toBeGreaterThan(0)
  })
})

import { describe, expect, it } from 'vitest'
import { createDemoAnalysis } from './demo'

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
})

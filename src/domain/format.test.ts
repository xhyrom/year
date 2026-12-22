import { describe, expect, it } from 'vitest'
import { formatCount, formatDuration, formatHour, formatPercent, formatStatsDay, formatStatsMonth, messageWord } from './format'

describe('messageWord', () => {
  it.each([[0, 'messages'], [1, 'message'], [2, 'messages'], [11, 'messages'], [21, 'messages'], [101, 'messages']] as const)('forms the correct English plural for %i messages', (count, expected) => {
    expect(messageWord(count)).toBe(expected)
  })
})

describe('period formatting', () => {
  it('localizes the busiest date and month in English', () => {
    expect(formatStatsDay('2025-01-05')).toBe('5 January 2025')
    expect(formatStatsMonth(2025, 5)).toBe('June')
  })
})

describe('formatDuration', () => {
  it.each([[0, '0 min'], [44.6, '45 min'], [60, '1 h'], [204, '3.4 h'], [180, '3 h'], [599, '10 h'], [7690, '128 h'], [190000, '3,167 h']] as const)('formats %f minutes as %s', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected)
  })
})

describe('formatCount', () => {
  it.each([[0, '0 days'], [1, '1 day'], [1204, '1,204 days']] as const)('formats %i as %s', (count, expected) => {
    expect(formatCount(count, 'day')).toBe(expected)
  })
})

describe('formatPercent', () => {
  it.each([[0, '0%'], [0.004, '<1%'], [0.005, '1%'], [0.41, '41%'], [1, '100%']] as const)('formats %f as %s', (share, expected) => {
    expect(formatPercent(share)).toBe(expected)
  })
})

describe('formatHour', () => {
  it.each([[0, '00:00'], [9, '09:00'], [21, '21:00']] as const)('formats %i as %s', (hour, expected) => {
    expect(formatHour(hour)).toBe(expected)
  })
})

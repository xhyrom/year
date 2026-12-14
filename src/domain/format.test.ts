import { describe, expect, it } from 'vitest'
import { formatDuration, formatStatsDay, formatStatsMonth, messageWord } from './format'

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

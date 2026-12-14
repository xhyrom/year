import { describe, expect, it } from 'vitest'
import { formatStatsDay, formatStatsMonth, messageWord } from './format'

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

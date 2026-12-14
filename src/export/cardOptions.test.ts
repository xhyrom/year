import { describe, expect, it } from 'vitest'
import { createDemoAnalysis } from '../domain/demo'
import { CARD_DIMENSIONS, cardFileName, presentableStats } from './cardOptions'

 describe('Card options and privacy', () => {
  it('uses exact social PNG dimensions', () => {
    expect(CARD_DIMENSIONS).toEqual({ story: { width: 1080, height: 1920 }, portrait: { width: 1080, height: 1350 }, square: { width: 1080, height: 1080 } })
  })

  it('creates deterministic safe filenames without accented or private profile text', () => {
    expect(cardFileName('portrait', 'story', 2025)).toBe('rewind-2025-portrait-story.png')
    expect(cardFileName('orbit', 'square', 2024)).toBe('rewind-2024-orbit-square.png')
  })

  it('redacts every server, channel and profile label without mutating source stats', () => {
    const stats = createDemoAnalysis().years[2025]
    const privateStats = presentableStats(stats, false)
    expect(privateStats.profile.displayName).toBe('You')
    expect(privateStats.topServers[0].label).toMatch(/^Server \d+$/)
    expect(privateStats.topConversations.every((item) => !item.label.includes('Night') && !item.label.includes('Mima') && !item.label.includes('#'))).toBe(true)
    expect(JSON.stringify(privateStats)).not.toContain('Side Quest')
    expect(JSON.stringify(privateStats)).not.toContain('signal_seeker')
    expect(stats.profile.displayName).toBe('Alex')
    expect(stats.topServers[0].label).toBe('Night FM')
  })

  it('preserves accurate labels only when names are explicitly enabled', () => {
    const stats = createDemoAnalysis().years[2025]
    expect(presentableStats(stats, true)).toBe(stats)
  })
})

import { describe, expect, it } from 'vitest'
import { MASCOT_PALETTES, defaultMascotFor } from './mascot'

 describe('defaultMascotFor', () => {
  it('creates deterministic archetype-specific defaults', () => {
    const first = defaultMascotFor('night-owl', 'person-2025')
    expect(first).toEqual(defaultMascotFor('night-owl', 'person-2025'))
    expect(first).toMatchObject({ eyes: 'sleepy', accessory: 'headphones', antenna: 'twin' })
  })

  it('gives the activity archetypes their own traits', () => {
    expect(defaultMascotFor('voice-goblin', 's')).toMatchObject({ accessory: 'headphones', mouth: 'open' })
    expect(defaultMascotFor('reaction-machine', 's')).toMatchObject({ eyes: 'star', antenna: 'loops' })
    expect(defaultMascotFor('lurker', 's')).toMatchObject({ eyes: 'sleepy', mouth: 'flat' })
  })

  it('uses the seed to vary cosmetic details without changing valid options', () => {
    const variants = ['a', 'b', 'c', 'd', 'e'].map((seed) => defaultMascotFor('balanced-echo', seed))
    expect(new Set(variants.map((item) => item.palette)).size).toBeGreaterThan(1)
    for (const item of variants) expect(item.body).toBe('bubble')
  })

  it('offers the retro palettes', () => {
    expect(MASCOT_PALETTES).toEqual({
      paper: { body: '#fbfbf7', ink: '#141414', accent: '#c8102e', background: '#fff' },
      ink: { body: '#141414', ink: '#fbfbf7', accent: '#c8102e', background: '#f1eee6' },
      red: { body: '#c8102e', ink: '#141414', accent: '#fbfbf7', background: '#fbe7ea' },
      amber: { body: '#a85a00', ink: '#141414', accent: '#fbfbf7', background: '#fbefdc' },
      green: { body: '#1f6a3b', ink: '#fbfbf7', accent: '#fbfbf7', background: '#e4f1e8' },
    })
  })
})

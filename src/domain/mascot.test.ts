import { describe, expect, it } from 'vitest'
import { defaultMascotFor } from './mascot'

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
})

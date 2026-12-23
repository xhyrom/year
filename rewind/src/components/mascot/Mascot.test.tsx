import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MASCOT_PALETTES, defaultMascotFor } from '../../domain/mascot'
import type { MascotConfig, MascotPalette } from '../../domain/mascot'
import { Mascot } from './Mascot'

const OFF_BODY = '#141414'
const palettes = Object.keys(MASCOT_PALETTES) as MascotPalette[]

function draw(config: Partial<MascotConfig>) {
  const { container } = render(<Mascot config={{ ...defaultMascotFor('balanced-echo', 'test'), ...config }} />)
  return (selector: string) => [...container.querySelectorAll(selector)]
}

/** Every stroke and fill that paints something inside the matched elements, including the elements themselves. */
function paints(elements: Element[]) {
  expect(elements.length).toBeGreaterThan(0)
  const nodes = elements.flatMap((element) => [element, ...element.querySelectorAll('*')])
  return nodes.flatMap((node) => [node.getAttribute('stroke'), node.getAttribute('fill')]).filter((paint) => paint !== null && paint !== 'none')
}

describe.each(palettes)('Mascot in the %s palette', (palette) => {
  const colors = MASCOT_PALETTES[palette]

  it.each(['twin', 'single', 'loops'] as const)('draws %s antennae in the off-body colour', (antenna) => {
    expect(new Set(paints(draw({ palette, antenna })('.mascot-antenna')))).toEqual(new Set([OFF_BODY]))
  })

  it.each(['headphones', 'halo'] as const)('draws the %s in the off-body colour', (accessory) => {
    expect(new Set(paints(draw({ palette, accessory })(`.mascot-${accessory}`)))).toEqual(new Set([OFF_BODY]))
  })

  it('outlines the cap, which rises above the body, in the off-body colour', () => {
    const [cap] = draw({ palette, accessory: 'cap' })('.mascot-cap')
    expect(cap).toHaveAttribute('stroke', OFF_BODY)
    expect(cap).toHaveAttribute('fill', colors.accent)
  })

  it.each(['orbit', 'grid', 'waves'] as const)('draws the %s backdrop in quiet muted lines', (backdrop) => {
    expect(draw({ palette, backdrop })('.mascot-backdrop')[0]).toHaveAttribute('stroke', '#6f6c66')
  })

  it('keeps the palette ink for the face and body outline', () => {
    const find = draw({ palette, body: 'round', eyes: 'sleepy', mouth: 'flat' })
    expect(find('.mascot-body')[0]).toHaveAttribute('stroke', colors.ink)
    expect(find('.mascot-eyes path')[0]).toHaveAttribute('stroke', colors.ink)
    expect(find('.mascot-mouth')[0]).toHaveAttribute('stroke', colors.ink)
  })
})

it('draws green eye glints and the tongue dark on the light eyes and mouth', () => {
  for (const eyes of ['bright', 'wink'] as const) {
    const find = draw({ palette: 'green', eyes, mouth: 'open' })
    expect(new Set(paints(find('.mascot-eyes circle[r="5"]')))).toEqual(new Set([OFF_BODY]))
    expect(paints(find('.mascot-mouth path'))).toEqual([OFF_BODY])
    expect(find('.mascot-eyes circle[r="17"]')[0]).toHaveAttribute('fill', MASCOT_PALETTES.green.ink)
    expect(find('.mascot-mouth ellipse')[0]).toHaveAttribute('fill', MASCOT_PALETTES.green.ink)
  }
})

it.each(palettes.filter((palette) => palette !== 'green'))('keeps the %s accent for glints and the tongue', (palette) => {
  const find = draw({ palette, eyes: 'bright', mouth: 'open' })
  const details = [...find('.mascot-eyes circle[r="5"]'), ...find('.mascot-mouth path')]
  expect(new Set(paints(details))).toEqual(new Set([MASCOT_PALETTES[palette].accent]))
})

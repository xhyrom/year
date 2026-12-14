import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDemoAnalysis } from '../domain/demo'
import { deriveArchetype } from '../domain/archetypes'
import { defaultMascotFor } from '../domain/mascot'
import { aggregateMessages } from '../domain/statistics'
import { Recap } from './Recap'

const analysis = createDemoAnalysis()
const stats = analysis.years[2025]

function renderRecap(openStudio = vi.fn(), customStats = stats) {
  const customArchetype = deriveArchetype(customStats)
  render(<Recap stats={customStats} archetype={customArchetype} mascot={defaultMascotFor(customArchetype.id, 'test')} onMascotChange={vi.fn()} onOpenStudio={openStudio} />)
  return openStudio
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })
})

describe('Recap', () => {
  it('opens with selected-year stats, seven scenes and reduced-motion semantics', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    renderRecap()
    const region = screen.getByRole('region', { name: 'Discord Rewind' })
    expect(region).toHaveAttribute('data-motion', 'reduced')
    expect(screen.getAllByRole('button', { name: /Scene \d of 7/ })).toHaveLength(7)
    expect(region).toHaveTextContent('1,426')
    expect(region.textContent).not.toMatch(/voice hours/i)
  })

  it('navigates forward and backward with visible controls', async () => {
    const user = userEvent.setup()
    renderRecap()
    await user.click(screen.getByRole('button', { name: 'Next scene' }))
    expect(screen.getByRole('heading', { name: 'Your signal, in numbers' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: /is on the air/ })).toBeVisible()
  })

  it('supports arrow, End and Home keyboard navigation', () => {
    renderRecap()
    const region = screen.getByRole('region', { name: 'Discord Rewind' })
    fireEvent.keyDown(region, { key: 'ArrowRight' })
    expect(screen.getByRole('heading', { name: 'Your signal, in numbers' })).toBeVisible()
    fireEvent.keyDown(region, { key: 'End' })
    expect(screen.getByRole('heading', { name: 'Night Owl' })).toBeVisible()
    fireEvent.keyDown(region, { key: 'Home' })
    expect(screen.getByRole('heading', { name: /is on the air/ })).toBeVisible()
  })

  it('skips to the archetype and provides a direct studio action', async () => {
    const user = userEvent.setup()
    const openStudio = renderRecap()
    await user.click(screen.getByRole('button', { name: 'Skip to archetype' }))
    expect(screen.getByRole('heading', { name: 'Night Owl' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Open Card Studio' }))
    expect(openStudio).toHaveBeenCalledOnce()
  })

  it('surfaces character counts, top periods and direct-message share across scenes', async () => {
    const user = userEvent.setup()
    renderRecap()
    await user.click(screen.getByRole('button', { name: 'Next scene' }))
    expect(screen.getByText('characters')).toBeVisible()
    expect(screen.getByText('Busiest month')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Next scene' }))
    expect(screen.getByText(/direct and group conversations/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Next scene' }))
    expect(screen.getByText('Busiest day')).toBeVisible()
  })

  it('renders an explicit quiet state for an empty year without NaN or Infinity', () => {
    const empty = aggregateMessages([], new Map(), analysis.profile, 2020)
    renderRecap(vi.fn(), empty)
    expect(screen.getByText('This year is quiet so far.')).toBeVisible()
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/)
  })
})

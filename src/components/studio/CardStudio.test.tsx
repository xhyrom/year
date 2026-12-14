import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createDemoAnalysis } from '../../domain/demo'
import { deriveArchetype } from '../../domain/archetypes'
import { defaultMascotFor } from '../../domain/mascot'
import type { CardTemplateId } from '../../domain/rewind'
import { CardStudio } from './CardStudio'

const stats = createDemoAnalysis().years[2025]
const archetype = deriveArchetype(stats)
const mascot = defaultMascotFor(archetype.id, 'studio')
const renderStudio = () => render(<CardStudio stats={stats} archetype={archetype} mascot={mascot} onBack={vi.fn()} />)

describe('CardStudio', () => {
  it('offers four distinct compositions and all three export formats', async () => {
    const user = userEvent.setup()
    renderStudio()
    const templates: [string, CardTemplateId][] = [['Design Signal Portrait', 'portrait'], ['Design Frequency', 'frequency'], ['Design Orbit', 'orbit'], ['Design Field Report', 'report']]
    for (const [label, id] of templates) {
      await user.click(screen.getByRole('button', { name: label }))
      expect(screen.getByTestId('preview-card')).toHaveAttribute('data-template', id)
      expect(screen.getByTestId('preview-card').textContent).toContain('2025')
    }
    for (const [label, format] of [['Story 9:16', 'story'], ['Post 4:5', 'portrait'], ['Square 1:1', 'square']] as const) {
      await user.click(screen.getByRole('button', { name: label }))
      expect(screen.getByTestId('preview-card')).toHaveAttribute('data-format', format)
    }
  })

  it('redacts private labels in preview and every offscreen export by default', () => {
    renderStudio()
    for (const card of screen.getAllByTestId('card-artwork')) {
      expect(card.textContent).not.toContain('Night FM')
      expect(card.textContent).not.toContain('Mima')
      expect(card.textContent).not.toContain('#night-radio')
      expect(card.textContent).toContain('Server 1')
    }
  })

  it('propagates explicit name visibility to all templates and export surfaces', async () => {
    const user = userEvent.setup()
    renderStudio()
    await user.click(screen.getByRole('checkbox', { name: /Show server names/ }))
    for (const id of ['portrait', 'frequency', 'orbit', 'report']) {
      await user.click(screen.getByRole('button', { name: new RegExp(id === 'portrait' ? 'Signal Portrait' : id === 'frequency' ? 'Frequency' : id === 'orbit' ? 'Orbit' : 'Field Report') }))
      expect(screen.getByTestId(`export-card-${id}`).textContent).toContain('Night FM')
    }
  })

  it('includes character, period and direct-message facts in the downloadable Field Report', async () => {
    const user = userEvent.setup()
    renderStudio()
    await user.click(screen.getByRole('button', { name: 'Design Field Report' }))
    for (const id of ['preview-card', 'export-card-report']) {
      const card = screen.getByTestId(id)
      expect(card.textContent).toContain('Characters')
      expect(card.textContent).toContain('Busiest day')
      expect(card.textContent).toContain('Busiest month')
      expect(card.textContent).toContain('DMs & groups')
    }
  })

  it('allows returning to the recap without discarding the analysis', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(<CardStudio stats={stats} archetype={archetype} mascot={mascot} onBack={onBack} />)
    await user.click(screen.getByRole('button', { name: 'Back to Rewind' }))
    expect(onBack).toHaveBeenCalledOnce()
  })
})

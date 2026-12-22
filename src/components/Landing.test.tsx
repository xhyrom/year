import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createDemoAnalysis } from '../domain/demo'
import { Landing } from './Landing'

function renderLanding(error: string | null = null) {
  const props = { onFile: vi.fn(), onDemo: vi.fn() }
  return { ...render(<Landing {...props} error={error} />), ...props }
}

describe('Landing', () => {
  it('opens with the masthead and a hero that circles the signal', () => {
    const { container } = renderLanding()
    const masthead = screen.getByRole('link', { name: 'Rewind home' }).closest('header')
    expect(masthead).toHaveClass('masthead')
    expect(masthead).toHaveTextContent('100% local')
    const hero = screen.getByRole('heading', { level: 1, name: 'Your year. Your signal.' })
    expect(hero.querySelector('.red-loop')).toHaveTextContent('signal')
    expect(container.querySelector('.signal-art, .hero-stage')).toBeNull()
  })

  it('offers a keycap ZIP button and a demo link', async () => {
    const { onDemo } = renderLanding()
    expect(screen.getByRole('button', { name: 'Choose ZIP' })).toHaveClass('keycap-primary')
    await userEvent.click(screen.getByRole('button', { name: 'Launch demo' }))
    expect(onDemo).toHaveBeenCalledOnce()
  })

  it('prints the demo archetype and mascot on a broadcast ticket', () => {
    renderLanding()
    const ticket = screen.getByRole('complementary', { name: 'Sample broadcast ticket' })
    expect(ticket).toHaveTextContent('Night Owl')
    expect(within(ticket).getByTestId('mascot')).toHaveAttribute('data-accessory', 'headphones')
    expect(ticket).toHaveTextContent(`${createDemoAnalysis().years[2025].longestStreak} days`)
  })

  it('shows a sample report strip with the real demo numbers', () => {
    renderLanding()
    const sample = screen.getByRole('region', { name: 'Sample report' })
    expect(within(sample).getByText('Messages').closest('div')).toHaveTextContent('1,426')
    expect(within(sample).getByRole('group', { name: /^Messages per day in 2025/ })).toBeInTheDocument()
    expect(sample).toHaveTextContent('sample data')
  })

  it('keeps the export instructions, the privacy note and import errors', () => {
    renderLanding('The ZIP could not be read.')
    expect(screen.getByText('How do I get my Discord Data Package?')).toBeInTheDocument()
    expect(screen.getByText(/No account\. No uploads\./)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('The ZIP could not be read.')
  })
})

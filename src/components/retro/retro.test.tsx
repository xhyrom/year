import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Keycap } from './Keycap'
import { KpiRow } from './KpiRow'
import { RankedTable } from './RankedTable'
import { RedLoop } from './RedLoop'
import { SectionHead } from './SectionHead'
import { Stamp } from './Stamp'

const rows = Array.from({ length: 8 }, (_, i) => ({ label: `Place ${i + 1}`, value: `${80 - i}`, share: (8 - i) / 8 }))

describe('SectionHead', () => {
  it('renders the number chip, title and note', () => {
    render(<SectionHead index="02" title="Volume" note="by month" />)
    expect(screen.getByText('02')).toHaveClass('section-head-chip')
    expect(screen.getByRole('heading', { level: 2, name: 'Volume' })).toBeInTheDocument()
    expect(screen.getByText('by month')).toBeInTheDocument()
  })
})

describe('KpiRow', () => {
  it('renders labelled tabular values and marks the accent', () => {
    render(<KpiRow items={[{ label: 'Messages', value: '12,345', accent: true }, { label: 'Active days', value: '210' }]} />)
    expect(screen.getByText('Messages')).toBeInTheDocument()
    expect(screen.getByText('12,345')).toHaveClass('tabular-nums', 'kpi-accent')
    expect(screen.getByText('210')).toHaveClass('tabular-nums')
    expect(screen.getByText('210')).not.toHaveClass('kpi-accent')
  })
})

describe('RankedTable', () => {
  it('shows five rows, then all, and toggles aria-expanded', async () => {
    const user = userEvent.setup()
    render(<RankedTable caption="Top servers" columns={['Server', 'Messages']} rows={rows} expandable />)
    expect(screen.getByRole('table', { name: 'Top servers' })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
    const toggle = screen.getByRole('button', { name: 'Show all 8' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await user.click(toggle)
    expect(screen.getAllByRole('row')).toHaveLength(9)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await user.click(toggle)
    expect(screen.getAllByRole('row')).toHaveLength(6)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('offers no toggle for five rows or fewer', () => {
    render(<RankedTable caption="Top" columns={['Name', 'Count']} rows={rows.slice(0, 5)} expandable />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows every row when not expandable', () => {
    render(<RankedTable caption="Top" columns={['Name', 'Count']} rows={rows} />)
    expect(screen.getAllByRole('row')).toHaveLength(9)
  })

  it('shows a quiet note under a label only when given', () => {
    render(<RankedTable caption="Top" columns={['Name', 'Count']} rows={[{ label: 'a', value: '1', note: 'Night FM' }, { label: 'b', value: '2' }]} />)
    expect(screen.getByRole('rowheader', { name: /^a/ })).toHaveTextContent('Night FM')
    expect(document.querySelectorAll('tbody small')).toHaveLength(1)
  })

  it('draws a clamped share bar only when a share is given', () => {
    const { container } = render(<RankedTable caption="Top" columns={['Name', 'Count']} rows={[
      { label: 'a', value: '1', share: 0.5 }, { label: 'b', value: '2', share: 3 }, { label: 'c', value: '3' },
    ]} />)
    const bars = container.querySelectorAll<HTMLElement>('.ranked-bar')
    expect([...bars].map((bar) => bar.style.width)).toEqual(['50%', '100%'])
  })
})

describe('RedLoop', () => {
  it('keeps the content readable and hides the drawing', () => {
    const { container } = render(<RedLoop>signal</RedLoop>)
    expect(screen.getByText('signal')).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('Stamp', () => {
  it('is red by default and can be ink', () => {
    render(<><Stamp>on air</Stamp><Stamp tone="ink">filed</Stamp></>)
    expect(screen.getByText('on air')).toHaveClass('stamp', 'stamp-red')
    expect(screen.getByText('filed')).toHaveClass('stamp', 'stamp-ink')
  })
})

describe('Keycap', () => {
  it('is a named, non-submitting button with a primary variant', async () => {
    const onClick = vi.fn()
    render(<><Keycap primary onClick={onClick}>Choose ZIP</Keycap><Keycap>Demo</Keycap></>)
    const primary = screen.getByRole('button', { name: 'Choose ZIP' })
    expect(primary).toHaveClass('keycap', 'keycap-primary')
    expect(primary).toHaveAttribute('type', 'button')
    expect(screen.getByRole('button', { name: 'Demo' })).not.toHaveClass('keycap-primary')
    await userEvent.click(primary)
    expect(onClick).toHaveBeenCalledOnce()
  })
})

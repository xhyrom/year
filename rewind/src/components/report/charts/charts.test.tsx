/// <reference types="vite/client" />
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import tokens from '../../../styles/tokens.css?raw'
import { createDemoAnalysis } from '../../../domain/demo'
import { RhythmSection } from '../sections/RhythmSection'
import { HourWave } from './HourWave'
import { MonthlyBars } from './MonthlyBars'
import { WeekdayGrid } from './WeekdayGrid'
import { YearHeatmap } from './YearHeatmap'

const zeros = (length: number) => Array.from({ length }, () => 0)
const days = () => [...document.querySelectorAll<SVGRectElement>('rect[data-date]')]
const day = (date: string) => document.querySelector<SVGRectElement>(`rect[data-date="${date}"]`)!
const position = (date: string) => [day(date).dataset.week, day(date).dataset.weekday]
const tooltip = () => document.querySelector('.chart-tip')

describe('YearHeatmap', () => {
  // weekday rows run Monday (0) to Sunday (6)
  it.each([
    [2025, 365, ['0', '2'], ['52', '2']],
    [2024, 366, ['0', '0'], ['52', '1']],
    [2023, 365, ['0', '6'], ['52', '6']],
    [2012, 366, ['0', '6'], ['53', '0']],
  ])('covers every day of %i with Jan 1 and Dec 31 in place', (year, length, first, last) => {
    render(<YearHeatmap year={year} daily={[]} />)
    expect(days()).toHaveLength(length)
    expect(new Set(days().map((rect) => rect.dataset.date)).size).toBe(length)
    expect(days()[0].dataset.date).toBe(`${year}-01-01`)
    expect(days().at(-1)!.dataset.date).toBe(`${year}-12-31`)
    expect(position(`${year}-01-01`)).toEqual(first)
    expect(position(`${year}-12-31`)).toEqual(last)
    // the drawing is wide enough for the last week
    const width = Number(document.querySelector('svg')!.getAttribute('viewBox')!.split(' ')[2])
    expect(Number(day(`${year}-12-31`).getAttribute('x')) + Number(day(`${year}-12-31`).getAttribute('width'))).toBeLessThanOrEqual(width)
  })

  it('fills empty days with tint and scales active days over four reds', () => {
    render(<YearHeatmap year={2025} daily={[
      { date: '2025-03-01', count: 1 }, { date: '2025-03-02', count: 20 }, { date: '2025-03-03', count: 30 }, { date: '2025-03-04', count: 40 },
    ]} />)
    expect(day('2025-01-01')).toHaveAttribute('fill', 'var(--tint)')
    const fills = ['01', '02', '03', '04'].map((date) => day(`2025-03-${date}`).getAttribute('fill'))
    expect(fills).toEqual(['var(--heat-1)', 'var(--heat-2)', 'var(--heat-3)', 'var(--heat-4)'])
  })

  it('gives the four active steps colours distinct from each other and from tint', () => {
    const value = (name: string): string => {
      const declared = new RegExp(`--${name}:\\s*([^;]+);`).exec(tokens)![1].trim().toLowerCase()
      const alias = /^var\(--(.+)\)$/.exec(declared)
      return alias ? value(alias[1]) : declared
    }
    const colours = ['tint', 'red-soft', 'heat-1', 'heat-2', 'heat-3', 'heat-4'].map(value)
    expect(new Set(colours).size).toBe(colours.length)
  })

  it('shows the date and exact count in a tooltip on focus and hover', async () => {
    const user = userEvent.setup()
    render(<YearHeatmap year={2025} daily={[{ date: '2025-03-12', count: 1234 }, { date: '2025-03-13', count: 1 }]} />)
    const busy = screen.getByRole('img', { name: '12 March 2025 · 1,234 messages' })
    expect(busy).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('img', { name: '13 March 2025 · 1 message' })).toBeInTheDocument()
    expect(tooltip()).toBeNull()

    await user.tab()
    expect(document.activeElement).toHaveAttribute('aria-label', '1 January 2025 · No messages')
    expect(tooltip()).toHaveTextContent('1 January 2025 · No messages')

    await user.hover(busy)
    expect(tooltip()).toHaveTextContent('12 March 2025 · 1,234 messages')
    await user.unhover(busy)
    expect(tooltip()).toHaveTextContent('1 January 2025 · No messages')
  })

  it('is a single tab stop', async () => {
    const user = userEvent.setup()
    render(<><YearHeatmap year={2025} daily={[]} /><button type="button">after</button></>)
    expect(days().filter((rect) => rect.getAttribute('tabindex') === '0')).toEqual([day('2025-01-01')])
    expect(days().filter((rect) => rect.getAttribute('tabindex') === '-1')).toHaveLength(364)
    await user.tab()
    expect(day('2025-01-01')).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus()
  })

  it('moves between days with the arrow keys, Home and End', async () => {
    const user = userEvent.setup()
    render(<><button type="button">before</button><YearHeatmap year={2025} daily={[]} /></>)
    await user.tab()
    await user.tab()
    const press = async (key: string, date: string, label: string) => {
      await user.keyboard(`{${key}}`)
      expect(day(date)).toHaveFocus()
      expect(day(date)).toHaveAttribute('tabindex', '0')
      expect(tooltip()).toHaveTextContent(`${label} · No messages`)
      expect(days().filter((rect) => rect.getAttribute('tabindex') === '0')).toHaveLength(1)
    }
    await press('ArrowRight', '2025-01-02', '2 January 2025')
    await press('ArrowDown', '2025-01-09', '9 January 2025')
    await press('ArrowLeft', '2025-01-08', '8 January 2025')
    await press('ArrowUp', '2025-01-01', '1 January 2025')
    // moves that would leave the year stay put
    await press('ArrowUp', '2025-01-01', '1 January 2025')
    await press('ArrowLeft', '2025-01-01', '1 January 2025')
    await press('End', '2025-12-31', '31 December 2025')
    await press('ArrowRight', '2025-12-31', '31 December 2025')
    await press('ArrowDown', '2025-12-31', '31 December 2025')
    await press('Home', '2025-01-01', '1 January 2025')
    // the grid remembers its day when focus comes back
    await user.keyboard('{ArrowDown}')
    await user.tab({ shift: true })
    await user.tab()
    expect(day('2025-01-08')).toHaveFocus()
  })

  it('leaves modified arrow keys to the browser', async () => {
    const user = userEvent.setup()
    render(<YearHeatmap year={2025} daily={[]} />)
    await user.tab()
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}')
    expect(day('2025-01-01')).toHaveFocus()
  })

  it('dismisses the tooltip with Escape, for focus and hover', async () => {
    const user = userEvent.setup()
    render(<YearHeatmap year={2025} daily={[]} />)
    await user.tab()
    await user.keyboard('{Escape}')
    expect(tooltip()).toBeNull()
    expect(day('2025-01-01')).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(tooltip()).toHaveTextContent('2 January 2025')
    await user.keyboard('{Escape}')
    await user.hover(day('2025-03-01'))
    expect(tooltip()).toHaveTextContent('1 March 2025')
    await user.keyboard('{Escape}')
    expect(tooltip()).toBeNull()
  })

  it('summarises the year and labels months and weekdays', () => {
    render(<YearHeatmap year={2025} daily={[{ date: '2025-03-12', count: 34 }, { date: '2025-04-01', count: 2 }]} />)
    const chart = screen.getByRole('group', { name: 'Messages per day in 2025: 36 messages on 2 active days. Busiest day: 12 March 2025 with 34 messages.' })
    for (const label of ['Jan', 'Dec', 'Mon', 'Sun']) expect(within(chart).getByText(label)).toBeInTheDocument()
  })

  it('says so when the year has no messages', () => {
    render(<YearHeatmap year={2025} daily={[]} />)
    expect(screen.getByRole('group', { name: 'Messages per day in 2025: no messages.' })).toBeInTheDocument()
  })
})

describe('HourWave', () => {
  const values = zeros(24).map((_, hour) => hour === 21 ? 1500 : hour)

  it('labels the peak hour and the hour ticks', () => {
    render(<HourWave values={values} />)
    const chart = screen.getByRole('group', { name: 'Messages by hour of day. Peak hour: 21:00 with 1,500 messages.' })
    expect(within(chart).getByText('Peak 21:00')).toBeInTheDocument()
    for (const tick of ['0', '6', '12', '18', '23']) expect(within(chart).getByText(tick)).toBeInTheDocument()
  })

  it('has a focusable tooltip per hour', async () => {
    const user = userEvent.setup()
    render(<HourWave values={values} />)
    expect(document.querySelectorAll('g[tabindex="0"]')).toHaveLength(24)
    await user.tab()
    expect(tooltip()).toHaveTextContent('00:00 · No messages')
    await user.tab()
    expect(tooltip()).toHaveTextContent('01:00 · 1 message')
    await user.tab({ shift: true })
    await user.tab({ shift: true })
    expect(tooltip()).toBeNull()
  })

  it('keeps the focused tooltip when the pointer passes over another hour', async () => {
    const user = userEvent.setup()
    render(<HourWave values={values} />)
    await user.tab()
    const other = screen.getByRole('img', { name: '21:00 · 1,500 messages' })
    await user.hover(other)
    expect(tooltip()).toHaveTextContent('21:00 · 1,500 messages')
    await user.unhover(other)
    expect(tooltip()).toHaveTextContent('00:00 · No messages')
  })

  it('marks no peak without messages', () => {
    render(<HourWave values={zeros(24)} />)
    expect(screen.getByRole('group', { name: 'Messages by hour of day. No messages.' })).toBeInTheDocument()
    expect(screen.queryByText(/Peak/)).not.toBeInTheDocument()
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/)
  })
})

describe.each([
  ['MonthlyBars', MonthlyBars, 12, ['Jan', 'Jun', 'Dec'], 'Messages by month. Busiest month: March with 1,200 messages.', 'March · 1,200 messages', 'Messages by month. No messages.'],
  ['WeekdayGrid', WeekdayGrid, 7, ['Mon', 'Thu', 'Sun'], 'Messages by weekday. Busiest day: Wednesday with 1,200 messages.', 'Wednesday · 1,200 messages', 'Messages by weekday. No messages.'],
])('%s', (_name, Chart, length, labels, summary, tip, emptySummary) => {
  const values = zeros(length).map((_, index) => index === 2 ? 1200 : index)

  it('labels its bars and has text alternatives', () => {
    render(<Chart values={values} />)
    const chart = screen.getByRole('group', { name: summary })
    for (const label of labels) expect(within(chart).getByText(label)).toBeInTheDocument()
    expect(within(chart).getByRole('img', { name: tip })).toHaveAttribute('tabindex', '0')
    expect(chart.querySelectorAll('g[tabindex="0"]')).toHaveLength(length)
  })

  it('shows a tooltip on focus', async () => {
    const user = userEvent.setup()
    render(<Chart values={values} />)
    await user.tab()
    await user.tab()
    await user.tab()
    expect(tooltip()).toHaveTextContent(tip)
  })

  it('draws empty values without NaN', () => {
    render(<Chart values={zeros(length)} />)
    expect(screen.getByRole('group', { name: emptySummary })).toBeInTheDocument()
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/)
  })
})

describe('RhythmSection', () => {
  it('shows the hour wave, weekdays and year calendar', () => {
    const stats = createDemoAnalysis().years[2025]
    render(<RhythmSection section={{ id: 'rhythm', index: '05', title: 'Rhythm' }} stats={stats} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Rhythm' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /^Messages by hour of day/ })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /^Messages by weekday/ })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /^Messages per day in 2025/ })).toBeInTheDocument()
    expect(days()).toHaveLength(365)
  })
})

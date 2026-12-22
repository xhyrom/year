import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PrivateInsights } from '../domain/rewind'
import { PrivateInsightsView } from './PrivateInsightsView'

const counters = { notificationClicks: 1200, appCrashes: null, logins: 14, captchas: 3, emailsOpened: 0, nitroUpsells: 9, messagesReported: null }
const insights: PrivateInsights = {
  years: {
    2024: { spend: [{ currency: 'EUR', amount: 9.99, count: 1 }], counters: { ...counters, notificationClicks: 40 } },
    2025: { spend: [{ currency: 'EUR', amount: 29.97, count: 3 }, { currency: 'USD', amount: 5, count: 1 }], counters },
  },
  allTime: { spend: [{ currency: 'EUR', amount: 39.96, count: 4 }, { currency: 'USD', amount: 5, count: 1 }], counters: { ...counters, notificationClicks: 5000 } },
  ageSignals: { estimatedAgeGroup: '25-34', inferredAgeGroup: '18-24', predictedAge: '2' },
  adTraits: [{ label: 'Game genres', values: ['Puzzle', 'Racing'] }, { label: 'Locale', values: ['en-GB'] }],
  account: { friends: 42, blocked: 3, connections: [{ type: 'spotify', count: 1 }, { type: 'steam', count: 2 }] },
}
const empty: PrivateInsights = { years: {}, allTime: { spend: [], counters: null }, ageSignals: null, adTraits: null, account: null }

function renderView(data = insights, year = 2025, source: 'demo' | 'package' = 'package') {
  const props = { onBack: vi.fn(), onOpenStudio: vi.fn() }
  const view = render(<PrivateInsightsView insights={data} year={year} source={source} {...props} />)
  return { ...view, ...props }
}

describe('PrivateInsightsView', () => {
  it('opens with the privacy sentence', () => {
    renderView()
    expect(screen.getByText('This section stays on your screen. It is never added to cards or downloads.')).toBeInTheDocument()
  })

  it('shows spend per currency for the year and all time', () => {
    renderView()
    const spend = screen.getByRole('region', { name: 'Spend' })
    const gbp = (currency: string, amount: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount)
    expect(within(spend).getByText(gbp('EUR', 29.97))).toBeInTheDocument()
    expect(within(spend).getByText(gbp('EUR', 39.96))).toBeInTheDocument()
    expect(within(spend).getByText(gbp('USD', 5), { selector: '[data-column="year"]' })).toBeInTheDocument()
  })

  it('shows different selected-year and all-time payment counts', () => {
    renderView()
    const spend = screen.getByRole('region', { name: 'Spend' })
    const euro = within(spend).getByText('EUR').closest('tr')!
    expect(euro.querySelector('[data-column="year"]')).toHaveTextContent('3 payments')
    expect(euro.querySelector('[data-column="all-time"]')).toHaveTextContent('4 payments')
  })

  it('shows unknown for null counters and real zeros', () => {
    renderView()
    const counterRegion = screen.getByRole('region', { name: 'Activity counters' })
    expect(within(counterRegion).getByText('App crashes').closest('tr')).toHaveTextContent('unknown')
    expect(within(counterRegion).getByText('Emails opened').closest('tr')).toHaveTextContent('0')
    expect(within(counterRegion).getByText('Captchas shown')).toBeInTheDocument()
    expect(within(counterRegion).getByText('Notification clicks').closest('tr')).toHaveTextContent('1,200')
  })

  it('shows age signals with explanations, account counts and ad traits', () => {
    renderView()
    expect(screen.getByText('Estimated age group')).toBeInTheDocument()
    expect(screen.getByText('Discord\'s model guess used for safety.')).toBeInTheDocument()
    expect(screen.queryByText('Inferred age group — Discord\'s model guess used for safety.')).not.toBeInTheDocument()
    expect(screen.getByText('25-34')).toBeInTheDocument()
    const account = screen.getByRole('region', { name: 'Account' })
    expect(within(account).getByText('Friends').closest('div')).toHaveTextContent('42')
    expect(within(account).getByText('steam').closest('li')).toHaveTextContent('2')
    const traits = within(screen.getByRole('region', { name: 'Ad traits' }))
    expect(traits.getByText('Game genres')).toBeInTheDocument()
    expect(traits.getByText('Locale')).toBeInTheDocument()
    expect(traits.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Puzzle', 'Racing', 'en-GB'])
  })

  it('prints timetable-style tables, numbered sections and trait chips', () => {
    renderView()
    for (const table of screen.getAllByRole('table')) expect(table).toHaveClass('tt')
    expect(screen.getAllByRole('table')).toHaveLength(2)
    expect([...document.querySelectorAll('.section-head-chip')].map((chip) => chip.textContent)).toEqual(['01', '02', '03', '04', '05'])
    const games = screen.getByRole('list', { name: 'Game genres' })
    expect(games).toHaveClass('trait-chips')
    expect(within(games).getAllByRole('listitem')).toHaveLength(2)
  })

  it('numbers only the sections it shows', () => {
    renderView({ ...insights, years: {}, allTime: { spend: [], counters: null } })
    expect([...document.querySelectorAll('.section-head')].map((head) => head.textContent)).toEqual([
      expect.stringMatching(/^01Age signals/), expect.stringMatching(/^02Account/), expect.stringMatching(/^03Ad traits/),
    ])
  })

  it('labels fictional account values only for the demo', () => {
    const { rerender, onBack, onOpenStudio } = renderView(insights, 2025, 'demo')
    const notice = 'This is a demo. These account values are fictional.'
    expect(screen.getByText(notice)).toBeInTheDocument()
    rerender(<PrivateInsightsView insights={insights} year={2025} source="package" onBack={onBack} onOpenStudio={onOpenStudio} />)
    expect(screen.queryByText(notice)).not.toBeInTheDocument()
  })

  it('omits every block whose source is null and explains why', () => {
    renderView(empty)
    for (const name of ['Spend', 'Activity counters', 'Age signals', 'Account', 'Ad traits']) expect(screen.queryByRole('region', { name })).not.toBeInTheDocument()
    expect(screen.getByText('This package holds no extra account data for this year.')).toBeInTheDocument()
  })

  it('re-renders the year column when the year changes', () => {
    const { rerender, onBack, onOpenStudio } = renderView(insights, 2025)
    const notificationRow = () => within(screen.getByRole('region', { name: 'Activity counters' })).getByText('Notification clicks').closest('tr')!
    expect(notificationRow()).toHaveTextContent('1,200')
    rerender(<PrivateInsightsView insights={insights} year={2024} source="package" onBack={onBack} onOpenStudio={onOpenStudio} />)
    expect(notificationRow()).toHaveTextContent('40')
    expect(screen.getAllByRole('columnheader', { name: '2024' })).toHaveLength(2)
  })

  it('wires the navigation buttons', async () => {
    const { onBack, onOpenStudio } = renderView()
    await userEvent.click(screen.getByRole('button', { name: 'Back to recap' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open Card Studio' }))
    expect(onBack).toHaveBeenCalledOnce()
    expect(onOpenStudio).toHaveBeenCalledOnce()
  })
})

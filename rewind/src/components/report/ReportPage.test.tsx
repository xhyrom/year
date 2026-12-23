import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deriveArchetype } from '../../domain/archetypes'
import { createDemoAnalysis } from '../../domain/demo'
import { defaultMascotFor } from '../../domain/mascot'
import type { PeriodStats } from '../../domain/rewind'
import { aggregateMessages } from '../../domain/statistics'
import { fixtureActivity } from '../../test/recapFixtures'
import { ReportPage } from './ReportPage'
import { reportSections } from './sections'

const demo = createDemoAnalysis()
const full: PeriodStats = { ...demo.years[2025], activity: fixtureActivity }
const empty = aggregateMessages([], new Map(), demo.profile, 2025)
const unlockHint = 'A new export with activity data unlocks voice, reactions and screen time.'

interface RenderOptions { stats?: PeriodStats; warnings?: string[]; activityStream?: 'analytics' | 'reporting' | null }

function renderReport({ stats = full, warnings = [], activityStream = 'analytics' }: RenderOptions = {}) {
  const archetype = deriveArchetype(stats)
  const onOpenStudio = vi.fn()
  const onOpenPrivate = vi.fn()
  render(<ReportPage stats={stats} archetype={archetype} mascot={defaultMascotFor(archetype.id, 'test')} onMascotChange={vi.fn()} onOpenStudio={onOpenStudio} onOpenPrivate={onOpenPrivate} warnings={warnings} activityStream={activityStream} />)
  return { onOpenStudio, onOpenPrivate }
}

const report = () => screen.getByRole('region', { name: 'Discord Rewind' })
const tabs = () => within(screen.getByRole('navigation', { name: 'Report sections' })).getAllByRole('button')
const activeTabs = () => tabs().filter((tab) => tab.hasAttribute('aria-current'))
const sectionIds = () => [...report().querySelectorAll('section[id^="report-"]')].map((section) => section.id)

function mockReducedMotion(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
}

const originalScrollIntoView = Element.prototype.scrollIntoView
const scrollIntoView = vi.fn()

beforeEach(() => {
  mockReducedMotion(false)
  scrollIntoView.mockReset()
  Element.prototype.scrollIntoView = scrollIntoView
})

afterEach(() => {
  vi.unstubAllGlobals()
  Element.prototype.scrollIntoView = originalScrollIntoView
})

describe('ReportPage', () => {
  it.each([
    ['a full year', full, 12],
    ['a year without activity', { ...full, activity: null }, 10],
    ['a year without messages', { ...empty, activity: fixtureActivity }, 5],
    ['an empty year', empty, 3],
  ])('lists tabs and sections in order for %s', (_label, stats, count) => {
    renderReport({ stats })
    const sections = reportSections(stats)
    expect(sections).toHaveLength(count)
    expect(tabs().map((tab) => tab.textContent)).toEqual(sections.map(({ title }) => title))
    expect(sectionIds()).toEqual(sections.map(({ id }) => `report-${id}`))
    for (const { id, index, title } of sections) {
      const section = document.getElementById(`report-${id}`)!
      expect(within(section).getByRole('heading', { level: 2, name: title })).toBeVisible()
      expect(section).toHaveTextContent(index)
    }
    expect(report().textContent).not.toMatch(/NaN|Infinity|undefined/)
  })

  it.each([
    ['smoothly', false, 'full', 'smooth'],
    ['instantly under reduced motion', true, 'reduced', 'instant'],
  ])('scrolls to a section %s and moves focus there', async (_label, reduced, motion, behavior) => {
    mockReducedMotion(reduced)
    const user = userEvent.setup()
    renderReport()
    expect(report()).toHaveAttribute('data-motion', motion)
    await user.click(screen.getByRole('button', { name: 'Habits' }))
    const habits = document.getElementById('report-habits')
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ behavior, block: 'start' })
    expect(scrollIntoView.mock.contexts[0]).toBe(habits)
    expect(habits).toHaveFocus()
  })

  it('keeps the first tab active without IntersectionObserver', () => {
    renderReport()
    expect(activeTabs()).toEqual([tabs()[0]])
    expect(tabs()[0]).toHaveAttribute('aria-current', 'location')
  })

  it('follows the topmost section on screen', () => {
    let notify!: IntersectionObserverCallback
    const observed: Element[] = []
    const disconnect = vi.fn()
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) { notify = callback }
      observe(element: Element) { observed.push(element) }
      disconnect = disconnect
    })
    renderReport()
    expect(observed.map((element) => element.id)).toEqual(sectionIds())
    const intersect = (...changes: [string, boolean][]) => act(() => notify(
      changes.map(([id, isIntersecting]) => ({ target: document.getElementById(`report-${id}`)!, isIntersecting }) as unknown as IntersectionObserverEntry),
      {} as IntersectionObserver,
    ))

    intersect(['places', true], ['volume', true])
    expect(activeTabs().map((tab) => tab.textContent)).toEqual(['Volume'])
    intersect(['volume', false])
    expect(activeTabs().map((tab) => tab.textContent)).toEqual(['Places'])
    intersect(['places', false])
    expect(activeTabs().map((tab) => tab.textContent)).toEqual(['Places'])
    expect(disconnect).not.toHaveBeenCalled()
  })

  it('shows one expandable note for package warnings on the opening', async () => {
    const user = userEvent.setup()
    renderReport({ warnings: ['messages/c1/messages.json could not be read', 'activity line 4 was skipped'] })
    const toggle = within(document.getElementById('report-opening')!).getByRole('button', { name: /Some parts of this package could not be read/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).not.toBeNull()
    expect(screen.getByText('activity line 4 was skipped')).not.toBeVisible()
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('messages/c1/messages.json could not be read')).toBeVisible()
    expect(screen.getByText('activity line 4 was skipped')).toBeVisible()
  })

  it('shows no warning note for a clean package', () => {
    renderReport()
    expect(screen.queryByText(/could not be read/)).not.toBeInTheDocument()
  })

  it('opens the private screen and Card Studio from the archetype section', async () => {
    const user = userEvent.setup()
    const { onOpenPrivate, onOpenStudio } = renderReport()
    const archetype = within(document.getElementById('report-archetype')!)
    await user.click(archetype.getByRole('button', { name: 'What Discord knows' }))
    expect(onOpenPrivate).toHaveBeenCalledOnce()
    await user.click(archetype.getByRole('button', { name: 'Open Card Studio' }))
    expect(onOpenStudio).toHaveBeenCalledOnce()
  })

  it.each([
    ['the package has no activity stream', full, null, true],
    ['the selected year has no activity', { ...full, activity: null }, 'analytics' as const, true],
    ['the year has activity', full, 'analytics' as const, false],
  ])('handles the unlock hint when %s', (_label, stats, activityStream, shown) => {
    renderReport({ stats, activityStream })
    expect(screen.queryAllByText(unlockHint)).toHaveLength(shown ? 1 : 0)
  })
})

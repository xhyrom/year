import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDemoAnalysis } from '../../domain/demo'
import { deriveArchetype } from '../../domain/archetypes'
import { defaultMascotFor } from '../../domain/mascot'
import { aggregateMessages } from '../../domain/statistics'
import type { CardFormat, CardTemplateId, PeriodStats } from '../../domain/rewind'
import { availableTemplates } from '../../export/cardOptions'
import type { StudioPalette } from '../../export/cardOptions'
import { downloadBlob, exportCardPng } from '../../export/png'
import { exportCardsZip } from '../../export/zip'
import { distinctiveNames, distinctivePeople, emptyActivity, fixtureActivity, longNames, noPeople } from '../../test/recapFixtures'
import { CardArtwork } from './cards'
import { CardStudio } from './CardStudio'

vi.mock('../../export/png', () => ({ exportCardPng: vi.fn(), downloadBlob: vi.fn() }))
vi.mock('../../export/zip', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../export/zip')>()
  return { exportCardsZip: vi.fn(actual.exportCardsZip) }
})

// The demo has voice; these tests need a year without activity as the baseline.
const stats: PeriodStats = { ...createDemoAnalysis().years[2025], activity: null }
const archetype = deriveArchetype(stats)
const mascot = defaultMascotFor(archetype.id, 'studio')
const renderStudio = () => render(<CardStudio stats={stats} archetype={archetype} mascot={mascot} onBack={vi.fn()} />)
const named: PeriodStats = { ...stats, activity: fixtureActivity, people: distinctivePeople }
const namedArchetype = deriveArchetype(named)
const formats: CardFormat[] = ['story', 'portrait', 'square']
const renderCard = (cardStats: PeriodStats, template: CardTemplateId, format: CardFormat = 'story', showNames = false, palette: StudioPalette = 'paper') =>
  within(render(<CardArtwork stats={cardStats} archetype={deriveArchetype(cardStats)} options={{ template, format, palette, showNames, avatar: mascot }} />).container).getByTestId('card-artwork')

/** Every place a name can appear on a card, filled with a 40+ character one. */
const longNamed: PeriodStats = {
  ...stats,
  profile: { ...stats.profile, displayName: longNames.profile },
  topServers: Array.from({ length: 5 }, (_, index) => ({ id: `s${index}`, label: `${index % 2 ? longNames.unbroken : longNames.server} ${index}`, count: 900 - index * 100 })),
  activity: { ...fixtureActivity, voice: { ...fixtureActivity.voice!, topPlaces: [longNames.server, longNames.unbroken, longNames.crew].map((label, index) => ({ id: `v${index}`, label, count: 900 - index * 100 })) } },
  people: {
    ...distinctivePeople,
    sidekick: { ...distinctivePeople.sidekick!, label: longNames.sidekick, groupVoiceMinutes: 45 },
    crews: [{ ...distinctivePeople.crews[0], label: longNames.crew, topMention: longNames.member, members: Array.from({ length: 9 }, (_, index) => `${longNames.member} ${index}`) }],
  },
}

const privateSentinels = ['AGE_GROUP_PRIVATE_FIXTURE', 'INFERRED_PRIVATE_FIXTURE', '31,337.77 PRIVATE_SPEND', 'Private ad trait', 'ACCOUNT_COUNT_5150']
function periodStatsWithPrivateSentinels(): PeriodStats {
  const base = createDemoAnalysis().years[2025]
  return {
    ...base,
    profile: { ...base.profile, displayName: privateSentinels[0], username: privateSentinels[1] },
    topServers: base.topServers.map((item, index) => index === 0 ? { ...item, label: privateSentinels[2] } : item),
    topConversations: base.topConversations.map((item, index) => index === 0 ? { ...item, label: privateSentinels[3] } : item),
    habits: { ...base.habits, mostMentioned: { id: '5150', label: privateSentinels[4], count: 4 } },
    activity: fixtureActivity,
    people: distinctivePeople,
  }
}

beforeAll(() => {
  if (!Blob.prototype.arrayBuffer) {
    Object.defineProperty(Blob.prototype, 'arrayBuffer', { configurable: true, value: function (this: Blob) {
      return new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as ArrayBuffer)
        reader.onerror = () => reject(reader.error)
        reader.readAsArrayBuffer(this)
      })
    } })
  }
})

beforeEach(() => {
  vi.mocked(exportCardPng).mockReset().mockImplementation(async (_element, options) => new Blob([options.template]))
  vi.mocked(exportCardsZip).mockClear()
  vi.mocked(downloadBlob).mockReset()
})

describe('CardStudio', () => {
  it('offers the four base templates and all three export formats without activity', async () => {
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

  it('offers on air and crew only when the year has voice time or people', async () => {
    const user = userEvent.setup()
    const { unmount } = renderStudio()
    expect(screen.queryByRole('button', { name: 'Design On air' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Design Crew' })).toBeInTheDocument()
    expect(screen.queryByTestId('export-card-on-air')).toBeNull()
    unmount()
    render(<CardStudio stats={named} archetype={namedArchetype} mascot={mascot} onBack={vi.fn()} />)
    for (const [label, id] of [['Design On air', 'on-air'], ['Design Crew', 'crew']] as const) {
      await user.click(screen.getByRole('button', { name: label }))
      expect(screen.getByTestId('preview-card')).toHaveAttribute('data-template', id)
      expect(screen.getByTestId(`export-card-${id}`)).toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: /Download all 6 cards/ })).toBeInTheDocument()
  })

  it('falls back to the portrait when the selected composition is not available for a new year', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<CardStudio stats={named} archetype={namedArchetype} mascot={mascot} onBack={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Design On air' }))
    const quiet = { ...named, activity: emptyActivity, people: noPeople }
    rerender(<CardStudio stats={quiet} archetype={deriveArchetype(quiet)} mascot={mascot} onBack={vi.fn()} />)
    expect(screen.getByTestId('preview-card')).toHaveAttribute('data-template', 'portrait')
    expect(screen.getByRole('button', { name: 'Design Signal Portrait' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Download all 4 cards/ })).toBeInTheDocument()
  })

  it('bundles only the available compositions into the ZIP', async () => {
    const user = userEvent.setup()
    renderStudio()
    await user.click(screen.getByRole('button', { name: /Download all 5 cards/ }))
    expect(exportCardsZip).toHaveBeenCalledOnce()
    expect(vi.mocked(exportCardsZip).mock.calls[0][0].map((record) => record.name)).toEqual(['portrait', 'frequency', 'orbit', 'report', 'crew'].map((template) => `rewind-2025-${template}-story.png`))
    await waitFor(() => expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'rewind-2025-story-cards.zip'))
  })

  it('offers the four print stocks and starts on paper', async () => {
    const user = userEvent.setup()
    renderStudio()
    const group = screen.getByRole('group', { name: 'Palette' })
    expect(within(group).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Theme paper', 'Theme ink', 'Theme red', 'Theme amber'])
    expect(within(group).getByRole('button', { name: 'Theme paper' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(group).getByRole('button', { name: 'Theme red' }))
    expect(within(group).getByRole('button', { name: 'Theme red' })).toHaveAttribute('aria-pressed', 'true')
    for (const card of screen.getAllByTestId('card-artwork')) expect(card.style.getPropertyValue('--card-bg')).toBe('#c8102e')
  })

  it('downloads from keycap buttons', () => {
    renderStudio()
    expect(screen.getByRole('button', { name: 'Download PNG' })).toHaveClass('keycap', 'keycap-primary')
    expect(screen.getByRole('button', { name: /Download all 5 cards/ })).toHaveClass('keycap')
    expect(screen.getByRole('button', { name: 'Back to Rewind' })).toHaveClass('keycap')
  })

  it('prints every card in an ink frame with four registration marks and the mascot on a stamp', () => {
    for (const template of availableTemplates(named)) {
      const card = renderCard(named, template)
      expect(card.querySelectorAll('.card-mark'), template).toHaveLength(4)
      expect(card.querySelectorAll('.card-stamp .mascot'), template).toHaveLength(1)
    }
  })

  it('prints frequency as a timetable of all 24 hours', () => {
    const cells = within(renderCard(named, 'frequency')).getAllByTestId('frequency-hour')
    expect(cells).toHaveLength(24)
    expect(cells[0].textContent).toBe(`00${new Intl.NumberFormat('en-GB').format(named.hourly[0])}`)
    expect(cells[23].textContent).toBe(`23${new Intl.NumberFormat('en-GB').format(named.hourly[23])}`)
  })

  it('claims no peak hour or night share for a year without messages', () => {
    const quiet = aggregateMessages([], new Map(), stats.profile, 2025)
    const card = renderCard(quiet, 'frequency')
    expect(card.textContent).not.toContain('Peak hour')
    expect(card.textContent).not.toContain('%')
    expect(card.textContent).toContain('No messages this year')
  })

  it('draws one route from the mascot to each top place, in rank order', () => {
    const card = renderCard(longNamed, 'orbit', 'square', true)
    expect(within(card).getAllByTestId('orbit-stop').map((stop) => stop.querySelector('strong')?.textContent)).toEqual(longNamed.topServers.map((server) => server.label))
    const routes = card.querySelectorAll<SVGPathElement>('.orbit-routes path')
    expect(routes).toHaveLength(5)
    // inline, because the PNG renderer drops stylesheet rules on shapes inside an SVG
    expect(routes[0].getAttribute('style')).toContain('var(--card-accent)')
  })

  it('ranks conversations on the Field Report when there are no servers', () => {
    const card = renderCard({ ...named, topServers: [] }, 'report')
    expect(card.querySelector('.report-places')?.textContent).toContain('Contact')
    expect(renderCard({ ...named, topServers: [], topConversations: [] }, 'report').querySelector('.report-places')).toBeNull()
  })

  it('prints long names in full when names are on and none of them when names are off', () => {
    const expected: Record<CardTemplateId, string[]> = {
      portrait: [longNames.profile, longNames.server],
      frequency: [longNames.server],
      orbit: [longNames.server, longNames.unbroken],
      report: [longNames.profile, longNames.server, longNames.unbroken],
      'on-air': [longNames.server, longNames.unbroken, longNames.crew],
      crew: [longNames.sidekick, longNames.crew, longNames.member],
    }
    for (const template of availableTemplates(longNamed)) for (const format of formats) {
      const shown = renderCard(longNamed, template, format, true).textContent
      for (const name of expected[template]) expect(shown, `${template} ${format} misses ${name}`).toContain(name)
      const hidden = renderCard(longNamed, template, format, false).textContent
      for (const name of Object.values(longNames)) expect(hidden, `${template} ${format} leaks ${name}`).not.toContain(name)
    }
  })

  it('hides every real name on every available card and format when names are off', () => {
    const templates = availableTemplates(named)
    expect(templates).toEqual(['portrait', 'frequency', 'orbit', 'report', 'on-air', 'crew'])
    for (const template of templates) for (const format of formats) {
      const card = renderCard(named, template, format)
      for (const name of distinctiveNames) expect(card.textContent, `${template} ${format} leaks ${name}`).not.toContain(name)
      for (const element of card.querySelectorAll('*')) for (const attribute of element.getAttributeNames()) {
        const value = element.getAttribute(attribute) ?? ''
        for (const name of distinctiveNames) expect(value, `${template} ${format} leaks ${name} in ${attribute}`).not.toContain(name)
      }
    }
  })

  it('shows the real names on on air and crew only when names are on', () => {
    expect(renderCard(named, 'crew', 'story', true).textContent).toContain('Zephyrine')
    expect(renderCard(named, 'crew', 'story', true).textContent).toContain('Lantern Club')
    expect(renderCard(named, 'crew', 'story', true).textContent).toContain('you mention Ottoline most')
    expect(renderCard(named, 'on-air', 'story', true).textContent).toContain('Weekend Crew')
  })

  it('builds on air as a schedule from voice hours, the longest call and the top places', () => {
    const card = renderCard(named, 'on-air')
    expect(card).toHaveAttribute('data-template', 'on-air')
    expect(card.textContent).toContain('128 h')
    expect(card.textContent).toContain('54 days')
    expect(within(card).getByTestId('on-air-longest').textContent).toContain('3.4 h')
    expect(within(card).getByTestId('on-air-longest').textContent).toContain('12 March 2025')
    const places = within(card).getAllByTestId('on-air-place')
    expect(places.map((place) => place.textContent)).toEqual([expect.stringContaining('Place 1'), expect.stringContaining('Place 2')])
    expect(places[0].textContent).toContain('50 h')
    expect(card.textContent).toContain('41%')
  })

  it('builds crew from the sidekick raw parts and the top group with its members', () => {
    const card = renderCard(named, 'crew')
    const sidekick = within(card).getByTestId('crew-sidekick')
    expect(sidekick.textContent).toContain('Your sidekick')
    for (const part of ['120', 'DM messages', '5 h', 'DM calls', '9', 'mentions', '40', 'group messages']) expect(sidekick.textContent).toContain(part)
    expect(sidekick.textContent).not.toContain('400')
    expect(sidekick.textContent).not.toContain('group calls')
    const group = within(card).getByTestId('crew-group')
    expect(group.textContent).toContain('Crew 1')
    expect(group.textContent).toContain('210')
    expect(group.textContent).toContain('you mention one member most')
    expect(group.textContent).not.toContain('you mention Member most')
    expect(within(group).getAllByTestId('crew-member').map((member) => member.textContent)).toEqual(['Member 1', 'Member 2', 'Member 3'])
    expect(card.textContent).not.toContain('Crew 2')
  })

  it('builds crew from whichever half exists', () => {
    const onlyCrew = renderCard({ ...named, people: { ...distinctivePeople, sidekick: null } }, 'crew')
    expect(within(onlyCrew).queryByTestId('crew-sidekick')).toBeNull()
    expect(within(onlyCrew).getByTestId('crew-group')).toBeInTheDocument()
    const onlySidekick = renderCard({ ...named, people: { ...distinctivePeople, crews: [] } }, 'crew')
    expect(within(onlySidekick).getByTestId('crew-sidekick')).toBeInTheDocument()
    expect(within(onlySidekick).queryByTestId('crew-group')).toBeNull()
  })

  it('adds voice and reaction rows to the Field Report only when they are known', () => {
    const facts = (cardStats: PeriodStats) => renderCard(cardStats, 'report').querySelector('.report-facts')?.textContent ?? ''
    expect(facts(named)).toContain('Voice128 h')
    expect(facts(named)).toContain('Reactions912')
    expect(facts(stats)).not.toContain('Voice')
    expect(facts(stats)).not.toContain('Reactions')
    const reactionsOnly = facts({ ...named, activity: { ...fixtureActivity, voice: null } })
    expect(reactionsOnly).not.toContain('Voice')
    expect(reactionsOnly).toContain('Reactions912')
  })

  it('never renders PeriodStats private sentinels or real names when names are off', () => {
    const year = periodStatsWithPrivateSentinels()
    for (const template of availableTemplates(year)) for (const format of formats) {
      const card = renderCard(year, template, format, false)
      for (const value of [...privateSentinels, ...distinctiveNames]) expect(card.textContent, `${template} ${format} leaks ${value}`).not.toContain(value)
    }
  })

  it('keeps PeriodStats private sentinels and real names out of every exported ZIP entry', async () => {
    const user = userEvent.setup()
    const year = periodStatsWithPrivateSentinels()
    vi.mocked(exportCardPng).mockImplementation(async (element) => new Blob([element.textContent ?? '']))
    render(<CardStudio stats={year} archetype={deriveArchetype(year)} mascot={mascot} onBack={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: /Download all 6 cards/ }))
    await waitFor(() => expect(downloadBlob).toHaveBeenCalledOnce())

    const zip = vi.mocked(downloadBlob).mock.calls[0][0] as Blob
    const reader = new ZipReader(new BlobReader(zip))
    const entries = await reader.getEntries()
    expect(entries).toHaveLength(6)
    for (const entry of entries) {
      if (entry.directory) continue
      const contents = await entry.getData!(new TextWriter())
      for (const value of [...privateSentinels, ...distinctiveNames]) expect(contents, `${entry.filename} leaks ${value}`).not.toContain(value)
    }
    await reader.close()
  })
})

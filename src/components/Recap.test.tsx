import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDemoAnalysis } from '../domain/demo'
import { deriveArchetype } from '../domain/archetypes'
import { defaultMascotFor } from '../domain/mascot'
import type { PeriodStats } from '../domain/rewind'
import { aggregateMessages } from '../domain/statistics'
import { emptyActivity, fixtureActivity, noPeople, voiceOnlyPeople } from '../test/recapFixtures'
import { Recap } from './Recap'
import { sceneList } from './sceneList'
import type { SceneId } from './sceneList'

const analysis = createDemoAnalysis()
const stats = analysis.years[2025]

const full: PeriodStats = {
  ...stats,
  activity: fixtureActivity,
  habits: {
    ...stats.habits,
    mostMentioned: { id: 'mima-id', label: 'Mima', count: 87 },
    topDomains: [
      { domain: 'one.example', count: 9 },
      { domain: 'two.example', count: 8 },
      { domain: 'three.example', count: 7 },
      { domain: 'four.example', count: 6 },
      { domain: 'five.example', count: 5 },
    ],
  },
  people: {
    ...stats.people,
    voiceSplit: { servers: 0.5, dms: 0.3, groups: 0.2 },
    sidekick: { id: 'mima-id', label: 'Mima', score: 2400, dmMessages: 1204, dmVoiceMinutes: 120, mentions: 87, groupMessages: 640, groupVoiceMinutes: 60 },
    crews: [{ id: 'weekend', label: 'Weekend Crew', members: ['Mima', 'Oskar', 'Tess'], messages: 640, share: 0.2, voiceMinutes: 3000, topMention: 'Oskar', busiestHour: 21 }],
  },
}

interface RenderOptions { stats?: PeriodStats; openStudio?: () => void; openPrivate?: () => void; warnings?: string[]; activityStream?: 'analytics' | 'reporting' | null }

function renderRecap({ stats: customStats = stats, openStudio = vi.fn(), openPrivate = vi.fn(), warnings = [], activityStream = null }: RenderOptions = {}) {
  const customArchetype = deriveArchetype(customStats)
  render(<Recap stats={customStats} archetype={customArchetype} mascot={defaultMascotFor(customArchetype.id, 'test')} onMascotChange={vi.fn()} onOpenStudio={openStudio} onOpenPrivate={openPrivate} warnings={warnings} activityStream={activityStream} />)
  return { openStudio, openPrivate, archetype: customArchetype }
}

function goToScene(customStats: PeriodStats, id: SceneId) {
  const scenes = sceneList(customStats)
  const index = scenes.findIndex((scene) => scene.id === id)
  if (index < 0) throw new Error(`scene ${id} is not listed`)
  fireEvent.click(screen.getByRole('button', { name: `Scene ${index + 1} of ${scenes.length}: ${scenes[index].title}` }))
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })
})

describe('Recap', () => {
  it('opens with selected-year stats, one rail button per listed scene and reduced-motion semantics', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    renderRecap()
    const region = screen.getByRole('region', { name: 'Discord Rewind' })
    expect(region).toHaveAttribute('data-motion', 'reduced')
    const scenes = sceneList(stats)
    const buttons = screen.getAllByRole('button', { name: /^Scene \d+ of \d+: / })
    expect(buttons).toHaveLength(scenes.length)
    scenes.forEach((scene, index) => expect(buttons[index]).toHaveAccessibleName(`Scene ${index + 1} of ${scenes.length}: ${scene.title}`))
    expect(region).toHaveTextContent(`01 / ${String(scenes.length).padStart(2, '0')}`)
    expect(region).toHaveTextContent('1,426')
    expect(region.textContent).not.toMatch(/voice hours/i)
  })

  it('rails all twelve scenes for a year with activity and jumps to the archetype on End', () => {
    const { archetype } = renderRecap({ stats: full })
    expect(screen.getAllByRole('button', { name: /^Scene \d+ of 12: / })).toHaveLength(12)
    const region = screen.getByRole('region', { name: 'Discord Rewind' })
    expect(region).toHaveTextContent('01 / 12')
    fireEvent.keyDown(region, { key: 'End' })
    expect(screen.getByRole('heading', { name: archetype.title })).toBeVisible()
    expect(region).toHaveTextContent('12 / 12')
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
    const { openStudio } = renderRecap()
    await user.click(screen.getByRole('button', { name: 'Skip to archetype' }))
    expect(screen.getByRole('heading', { name: 'Night Owl' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Open Card Studio' }))
    expect(openStudio).toHaveBeenCalledOnce()
  })

  it('surfaces character counts, top periods and the servers, DMs and groups split across scenes', () => {
    renderRecap()
    goToScene(stats, 'volume')
    expect(screen.getByText('characters')).toBeVisible()
    expect(screen.getByText('Busiest month')).toBeVisible()
    goToScene(stats, 'places')
    const split = screen.getByTestId('places-split')
    expect(split).toHaveTextContent('60% in servers')
    expect(split).toHaveTextContent('20% in direct messages')
    expect(split).toHaveTextContent('20% in group chats')
    goToScene(stats, 'rhythm')
    expect(screen.getByText('Busiest day')).toBeVisible()
  })

  it('shows the sidekick with raw parts and the top crew', () => {
    renderRecap({ stats: full })
    goToScene(full, 'people')
    const scene = screen.getByTestId('scene-people')
    expect(within(scene).getByRole('heading', { name: 'Mima' })).toBeVisible()
    expect(scene).toHaveTextContent('1,204 DM messages')
    expect(scene).toHaveTextContent('3 h of calls')
    expect(scene).toHaveTextContent('87 mentions')
    expect(scene).toHaveTextContent('640 group messages together')
    expect(scene).not.toHaveTextContent('2,400')
    expect(scene).toHaveTextContent('Weekend Crew')
    expect(scene).toHaveTextContent('Mima, Oskar, Tess')
    const voiceSplit = within(scene).getByTestId('voice-split')
    expect(voiceSplit).toHaveTextContent('Voice time')
    expect(voiceSplit).toHaveTextContent('50% servers')
    expect(voiceSplit).toHaveTextContent('30% direct messages')
    expect(voiceSplit).toHaveTextContent('20% group chats')
  })

  it('hides the voice split when voice shares are unavailable', () => {
    const withoutVoiceSplit = { ...full, people: { ...full.people, voiceSplit: null } }
    renderRecap({ stats: withoutVoiceSplit })
    goToScene(withoutVoiceSplit, 'people')
    expect(screen.queryByTestId('voice-split')).not.toBeInTheDocument()
  })

  it('shows voice hours, the longest call and the top place on air', () => {
    renderRecap({ stats: full })
    goToScene(full, 'on-air')
    const scene = screen.getByTestId('scene-on-air')
    expect(scene).toHaveTextContent('128 h')
    expect(scene).toHaveTextContent('Longest call')
    expect(scene).toHaveTextContent('3.4 h')
    expect(scene).toHaveTextContent('12 March 2025')
    expect(scene).toHaveTextContent('Weekend Crew')
    expect(scene).toHaveTextContent('50 h')
  })

  it('shows opens, time in app, devices and unknown community counters on screen time', () => {
    renderRecap({ stats: full })
    goToScene(full, 'screen-time')
    const scene = screen.getByTestId('scene-screen-time')
    expect(scene).toHaveTextContent('2,311')
    expect(scene).toHaveTextContent('app opens')
    expect(scene).toHaveTextContent('317 h')
    expect(scene).toHaveTextContent('Desktop')
    expect(scene).toHaveTextContent('200 h')
    expect(scene).toHaveTextContent('Mobile')
    expect(scene).toHaveTextContent('108 h')
    expect(scene).toHaveTextContent('Messages edited')
    expect(scene).toHaveTextContent('unknown')
  })

  it('says no device time was recorded when known device minutes are all zero', () => {
    const zeroDevices = { ...full, activity: { ...fixtureActivity, app: { ...fixtureActivity.app, devices: { desktop: 0, mobile: 0, other: 0 } } } }
    renderRecap({ stats: zeroDevices })
    goToScene(zeroDevices, 'screen-time')
    const scene = screen.getByTestId('scene-screen-time')
    expect(scene).toHaveTextContent('No device time was recorded this year.')
    expect(scene).not.toHaveTextContent(/device time is unknown/i)
  })

  it('says device time is unknown only when devices are null', () => {
    const unknownDevices = { ...full, activity: { ...fixtureActivity, app: { ...fixtureActivity.app, devices: null } } }
    renderRecap({ stats: unknownDevices })
    goToScene(unknownDevices, 'screen-time')
    expect(screen.getByTestId('scene-screen-time')).toHaveTextContent('Device time is unknown for this year.')
  })

  it('leads screen time with time in app when opens are unknown and never headlines unknown', () => {
    const unknownOpens = { ...full, activity: { ...fixtureActivity, app: { ...fixtureActivity.app, opens: null } } }
    renderRecap({ stats: unknownOpens })
    goToScene(unknownOpens, 'screen-time')
    const scene = screen.getByTestId('scene-screen-time')
    const headline = scene.querySelector('.screen-lead > strong')
    expect(headline).toHaveTextContent('317 h')
    expect(scene).toHaveTextContent('in the app')
    expect(scene.querySelector('.is-unknown')).toHaveTextContent('unknown')
    for (const strong of scene.querySelectorAll('strong:not(.is-unknown)')) expect(strong).not.toHaveTextContent('unknown')
  })

  it('shows the people scene for a voice-only sidekick in a year without messages', () => {
    const voiceOnly = { ...full, messageCount: 0, people: voiceOnlyPeople }
    renderRecap({ stats: voiceOnly })
    goToScene(voiceOnly, 'people')
    const scene = screen.getByTestId('scene-people')
    expect(within(scene).getByRole('heading', { name: 'Mima' })).toBeVisible()
    expect(scene).toHaveTextContent('3 h of calls')
    expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined|0 DM messages/)
  })

  it('shows a reactions column on the emoji scene only when reactions exist', () => {
    renderRecap({ stats: full })
    goToScene(full, 'emoji')
    expect(screen.getByRole('heading', { name: 'Reactions' })).toBeVisible()
    expect(screen.getByTestId('scene-emoji')).toHaveTextContent('912')
  })

  it('hides the reactions column without reaction data', () => {
    const withoutReactions = { ...full, activity: { ...fixtureActivity, reactions: null } }
    renderRecap({ stats: withoutReactions })
    goToScene(withoutReactions, 'emoji')
    expect(screen.queryByRole('heading', { name: 'Reactions' })).not.toBeInTheDocument()
  })

  it('shows habits and moments', () => {
    renderRecap({ stats: full })
    goToScene(full, 'habits')
    expect(screen.getByTestId('scene-habits')).toHaveTextContent('Questions')
    expect(screen.getByTestId('scene-habits')).toHaveTextContent(`${full.habits.mentionCount} mentions of people`)
    goToScene(full, 'moments')
    const moments = screen.getByTestId('scene-moments')
    expect(moments).toHaveTextContent('First message')
    expect(moments).toHaveTextContent('#night-radio')
    expect(moments).toHaveTextContent('Last message')
    expect(moments).toHaveTextContent('#side-quests')
  })

  it('shows the most-mentioned person and all five top domains', () => {
    renderRecap({ stats: full })
    goToScene(full, 'habits')
    const scene = screen.getByTestId('scene-habits')
    expect(scene).toHaveTextContent('Most mentioned: Mima (87 mentions)')
    for (const domain of full.habits.topDomains) expect(scene).toHaveTextContent(`${domain.domain} (${domain.count})`)
  })

  it.each([
    ['voice hours', fixtureActivity, '128 h in voice'],
    ['app opens', { ...fixtureActivity, voice: null }, '2,311 app opens'],
    ['reactions', { ...fixtureActivity, voice: null, app: emptyActivity.app }, '912 reactions'],
  ])('leads the opening of a year without messages with %s', (_label, activity, lead) => {
    renderRecap({ stats: { ...full, messageCount: 0, people: noPeople, activity } })
    const opening = screen.getByTestId('scene-opening')
    expect(opening).toHaveTextContent(lead)
    expect(opening).not.toHaveTextContent('0 messages')
  })

  it('falls back to a quiet line when a year has neither messages nor activity numbers', () => {
    renderRecap({ stats: { ...full, messageCount: 0, people: noPeople, activity: emptyActivity } })
    expect(screen.getByTestId('scene-opening')).toHaveTextContent('A quiet year on the air.')
    expect(screen.getAllByRole('button', { name: /^Scene \d+ of 3: / })).toHaveLength(3)
  })

  it('shows one expandable note for package warnings on the opening', async () => {
    const user = userEvent.setup()
    renderRecap({ warnings: ['messages/c1/messages.json could not be read', 'activity line 4 was skipped'] })
    const toggle = screen.getByRole('button', { name: /Some parts of this package could not be read/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).not.toBeNull()
    expect(screen.getByText('activity line 4 was skipped')).not.toBeVisible()
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('messages/c1/messages.json could not be read')).toBeVisible()
    expect(screen.getByText('activity line 4 was skipped')).toBeVisible()
  })

  it('shows no warning note for a clean package', () => {
    renderRecap()
    expect(screen.queryByText(/could not be read/)).not.toBeInTheDocument()
  })

  it('names what a new export unlocks and links to what Discord knows on the archetype', async () => {
    const user = userEvent.setup()
    const { openPrivate } = renderRecap({ activityStream: null })
    fireEvent.keyDown(screen.getByRole('region', { name: 'Discord Rewind' }), { key: 'End' })
    expect(screen.getByText('A new export with activity data unlocks voice, reactions and screen time.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'What Discord knows' }))
    expect(openPrivate).toHaveBeenCalledOnce()
  })

  it('shows the unlock hint for a demo year without selected-year activity', () => {
    const demo2024 = analysis.years[2024]
    renderRecap({ stats: demo2024, activityStream: analysis.activityStream })
    fireEvent.keyDown(screen.getByRole('region', { name: 'Discord Rewind' }), { key: 'End' })
    expect(screen.getByText('A new export with activity data unlocks voice, reactions and screen time.')).toBeVisible()
  })

  it('does not show the unlock hint when the package has activity', () => {
    renderRecap({ stats: full, activityStream: 'analytics' })
    fireEvent.keyDown(screen.getByRole('region', { name: 'Discord Rewind' }), { key: 'End' })
    expect(screen.queryByText(/unlocks voice/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'What Discord knows' })).toBeVisible()
  })

  it('renders an explicit quiet state for an empty year without NaN or Infinity', () => {
    const empty = aggregateMessages([], new Map(), analysis.profile, 2020)
    renderRecap({ stats: empty })
    expect(screen.getByText('A quiet year on the air.')).toBeVisible()
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/)
  })

  it('renders every listed scene of a full year without NaN or Infinity', () => {
    renderRecap({ stats: full })
    for (const scene of sceneList(full)) {
      goToScene(full, scene.id)
      expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined/)
    }
  })
})

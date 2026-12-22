import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentType } from 'react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { deriveArchetype } from '../../../domain/archetypes'
import { createDemoAnalysis } from '../../../domain/demo'
import { defaultMascotFor } from '../../../domain/mascot'
import type { ActivityStats, PeriodStats } from '../../../domain/rewind'
import { aggregateMessages } from '../../../domain/statistics'
import { emptyActivity, fixtureActivity, noPeople, voiceOnlyPeople } from '../../../test/recapFixtures'
import { AchievementsSection } from './AchievementsSection'
import { ArchetypeSection } from './ArchetypeSection'
import { EmojiSection } from './EmojiSection'
import { HabitsSection } from './HabitsSection'
import { MomentsSection } from './MomentsSection'
import { OnAirSection } from './OnAirSection'
import { OpeningSection } from './OpeningSection'
import { PeopleSection } from './PeopleSection'
import { PlacesSection } from './PlacesSection'
import { RhythmSection } from './RhythmSection'
import { ScreenTimeSection } from './ScreenTimeSection'
import type { SectionProps } from './sectionProps'
import { VolumeSection } from './VolumeSection'

const demo = createDemoAnalysis()
const base = demo.years[2025]
const longName = 'The Extraordinarily Long Winded Midnight Broadcasting Society'
const unbrokenName = 'x'.repeat(48)

const full: PeriodStats = {
  ...base,
  messageCount: 12345,
  activeDays: 210,
  wordCount: 98765,
  characterCount: 543210,
  attachmentCount: 1017,
  averageWords: 8.04,
  longestStreak: 31,
  uniqueConversations: 1204,
  uniqueServers: 7,
  activity: fixtureActivity,
  topServers: Array.from({ length: 7 }, (_, index) => ({ id: `s${index}`, label: `Server ${index + 1}`, count: 7000 - index * 1000, kind: 'guild' as const })),
  topConversations: [
    { id: 'c1', label: '#night-radio', count: 4321, kind: 'guild', guildName: 'Night FM' },
    { id: 'c2', label: 'Mima', count: 1204, kind: 'dm' },
  ],
  topEmojis: [{ value: '🔥', label: '🔥', count: 1500, custom: false }, { value: ':signal:', label: ':signal:', count: 40, custom: true }],
  emojiCount: 1540,
  emojiPerMessage: 0.1247,
  habits: {
    questionMessages: 2469, laughMessages: 1111, capsMessages: 12, linkMessages: 300, gifMessages: 45,
    topDomains: ['one', 'two', 'three', 'four', 'five'].map((name, index) => ({ domain: `${name}.example`, count: 1009 - index })),
    lengthBuckets: [100, 4000, 6000, 1500, 200], longestMessageWords: 1312, mentionCount: 1500, everyoneMentions: 1,
    mostMentioned: { id: 'mima-id', label: 'Mima', count: 87 },
  },
  moments: {
    firstMessage: { timestamp: new Date(2025, 0, 2, 9, 5).toISOString(), placeId: 'c1', placeLabel: '#night-radio', kind: 'guild' },
    lastMessage: { timestamp: new Date(2025, 11, 30, 23, 41).toISOString(), placeId: 'c2', placeLabel: 'Mima', kind: 'dm' },
    peakHour: { date: '2025-03-12', hour: 9, count: 1042 },
    longestSilence: { days: 38, lastActive: '2025-07-01', comeback: '2025-08-09' },
    newConversations: 1, newServers: 2,
  },
  people: {
    sidekick: { id: 'mima-id', label: 'Mima', score: 2400, dmMessages: 1204, dmVoiceMinutes: 120, mentions: 87, groupMessages: 640, groupVoiceMinutes: 60 },
    crews: [
      { id: 'weekend', label: 'Weekend Crew', members: ['Mima', 'Oskar', 'Tess'], messages: 1640, share: 0.2, voiceMinutes: 3000, topMention: 'Oskar', busiestHour: 9 },
      { id: 'quiet', label: 'Quiet Crew', members: ['Ari'], messages: 20, share: 0.002, voiceMinutes: null, topMention: null, busiestHour: null },
    ],
    split: { servers: 0.6, dms: 0.25, groups: 0.15 },
    voiceSplit: { servers: 0.5, dms: 0.3, groups: 0.2 },
  },
}

const quiet = aggregateMessages([], new Map(), demo.profile, 2025)
const withActivity = (activity: Partial<ActivityStats>): PeriodStats => ({ ...full, activity: { ...fixtureActivity, ...activity } })

function show(Section: ComponentType<SectionProps>, stats: PeriodStats = full) {
  const { container } = render(<Section section={{ id: 'opening', index: '01', title: 'Section title' }} stats={stats} archetype={deriveArchetype(stats)} />)
  expect(within(container).getByRole('heading', { level: 2, name: 'Section title' })).toBeVisible()
  expect(container.textContent).not.toMatch(/NaN|Infinity|undefined|null/)
  return container
}

/** The value next to a label in a KPI row or fact list. */
const valueOf = (label: string) => screen.getByText(label, { selector: 'dt' }).parentElement!.querySelector('dd')!
const table = (name: string) => screen.getByRole('table', { name })
const rowOf = (name: string, label: string) => within(table(name)).getByText(label).closest('tr')!

describe('OpeningSection', () => {
  it('shows the key numbers and previews the archetype', () => {
    const container = show(OpeningSection)
    expect(valueOf('Messages')).toHaveTextContent('12,345')
    expect(valueOf('Active days')).toHaveTextContent('210')
    expect(valueOf('In voice')).toHaveTextContent('128 h')
    expect(valueOf('Reactions added')).toHaveTextContent('912')
    expect(container).toHaveTextContent(deriveArchetype(full).title)
  })

  it.each([['no activity', null], ['unknown parts', emptyActivity]])('hides voice and reactions with %s', (_label, activity) => {
    show(OpeningSection, { ...full, activity })
    expect(valueOf('Messages')).toHaveTextContent('12,345')
    expect(screen.queryByText('In voice')).not.toBeInTheDocument()
    expect(screen.queryByText('Reactions added')).not.toBeInTheDocument()
  })

  const headline = (container: HTMLElement) => [...container.querySelectorAll('.kpi-row dt')].map((term) => term.textContent)
  const silent = (activity: ActivityStats | null) => {
    const container = show(OpeningSection, { ...quiet, activity })
    expect(screen.getByText('This export has no sent messages for 2025.')).toBeVisible()
    expect(screen.queryByText('Messages')).not.toBeInTheDocument()
    expect(screen.queryByText('Active days')).not.toBeInTheDocument()
    return container
  }

  it('leads an activity-only year with voice time, then app opens and reactions', () => {
    const container = silent(fixtureActivity)
    expect(headline(container)).toEqual(['In voice', 'App opens', 'Reactions added'])
    expect(valueOf('In voice')).toHaveClass('kpi-accent')
    expect(valueOf('App opens')).toHaveTextContent('2,311')
    expect(container.querySelectorAll('.kpi-accent')).toHaveLength(1)
  })

  it('accents the first activity number there is', () => {
    const container = silent({ ...fixtureActivity, voice: null })
    expect(headline(container)).toEqual(['App opens', 'Reactions added'])
    expect(valueOf('App opens')).toHaveClass('kpi-accent')
  })

  it.each([
    ['no activity', null],
    ['only unknown parts', emptyActivity],
    ['only zeroes', { ...emptyActivity, app: { ...emptyActivity.app, opens: 0 }, reactions: { count: 0, top: [] } }],
  ])('shows a quiet note instead of numbers with %s', (_label, activity) => {
    const container = silent(activity)
    expect(container.querySelector('.kpi-row')).toBeNull()
    expect(screen.getByText('No voice time, app opens or reactions to show for this year.')).toHaveClass('report-quiet')
  })
})

describe('VolumeSection', () => {
  it('shows messages by month and the volume facts', () => {
    show(VolumeSection)
    expect(screen.getByRole('group', { name: /^Messages by month/ })).toBeInTheDocument()
    expect(valueOf('Words')).toHaveTextContent('98,765')
    expect(valueOf('Characters')).toHaveTextContent('543,210')
    expect(valueOf('Attachments')).toHaveTextContent('1,017')
    expect(valueOf('Average words per message')).toHaveTextContent(/^8$/)
    expect(valueOf('Longest streak')).toHaveTextContent('31 days')
    expect(valueOf('Messages per active day')).toHaveTextContent(/^58\.8$/)
  })

  it('leaves out messages per active day without active days', () => {
    show(VolumeSection, { ...full, messageCount: 0, activeDays: 0 })
    expect(screen.queryByText('Messages per active day')).not.toBeInTheDocument()
  })
})

describe('RhythmSection', () => {
  it('names the busiest day and the night share', () => {
    show(RhythmSection, { ...full, busiestDay: { date: '2025-03-12', count: 1042 }, nightRatio: 0.41 })
    expect(valueOf('Busiest day')).toHaveTextContent('12 March 2025')
    expect(valueOf('Busiest day')).toHaveTextContent('1,042 messages')
    expect(valueOf('Sent between 22:00 and 06:00')).toHaveTextContent('41%')
  })

  it('leaves both out of a year without messages', () => {
    show(RhythmSection, quiet)
    expect(screen.queryByText('Busiest day')).not.toBeInTheDocument()
    expect(screen.queryByText('Sent between 22:00 and 06:00')).not.toBeInTheDocument()
  })
})

describe('PlacesSection', () => {
  it('ranks servers and conversations and expands past five rows', async () => {
    const container = show(PlacesSection)
    expect(container).toHaveTextContent('1,204 conversations across 7 servers')
    expect(rowOf('Top servers', 'Server 1')).toHaveTextContent('7,000')
    expect(rowOf('Top conversations', '#night-radio')).toHaveTextContent('4,321')
    expect(rowOf('Top conversations', '#night-radio')).toHaveTextContent('Night FM')
    expect(screen.queryByText('Server 7')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show all 7' }))
    expect(rowOf('Top servers', 'Server 7')).toHaveTextContent('1,000')
  })

  it('leaves the splits to the people section and copes without servers', () => {
    show(PlacesSection, { ...full, topServers: [] })
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(screen.getByText('No server activity this year.')).toBeVisible()
  })
})

describe('PeopleSection', () => {
  it('shows the sidekick with raw parts, never the score', () => {
    const container = show(PeopleSection)
    expect(screen.getByRole('heading', { level: 3, name: 'Mima' })).toBeVisible()
    expect(valueOf('DM messages')).toHaveTextContent('1,204')
    expect(valueOf('Calls')).toHaveTextContent('3 h')
    expect(valueOf('Mentions')).toHaveTextContent('87')
    expect(valueOf('Group messages together')).toHaveTextContent('640')
    expect(container).not.toHaveTextContent('2,400')
  })

  it('lists the crew roster with what is known about each', () => {
    show(PeopleSection)
    const crew = rowOf('Your crews', 'Weekend Crew')
    for (const text of ['1,640', 'Mima, Oskar, Tess', '20% of your messages', '50 h on calls', 'you mention Oskar most', 'busiest at 09:00']) expect(crew).toHaveTextContent(text)
    expect(rowOf('Your crews', 'Quiet Crew')).not.toHaveTextContent(/calls|mention|busiest/)
  })

  it('shows how messages and voice time split', () => {
    show(PeopleSection)
    expect(screen.getByRole('group', { name: 'Messages' })).toHaveTextContent('25% direct messages')
    expect(screen.getByRole('group', { name: 'Voice time' })).toHaveTextContent('30% direct messages')
  })

  it('hides the voice split when null', () => {
    show(PeopleSection, { ...full, people: { ...full.people, voiceSplit: null } })
    expect(screen.getByRole('group', { name: 'Messages' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Voice time' })).not.toBeInTheDocument()
  })

  it('leaves out empty parts for a sidekick known only from calls', () => {
    show(PeopleSection, { ...full, messageCount: 0, people: voiceOnlyPeople })
    expect(valueOf('Calls')).toHaveTextContent('3 h')
    for (const label of ['DM messages', 'Mentions', 'Group messages together']) expect(screen.queryByText(label)).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Messages' })).not.toBeInTheDocument()
    expect(screen.getByText('No group chats this year.')).toBeVisible()
  })

  it('says so when no one stood out', () => {
    show(PeopleSection, { ...full, people: { ...noPeople, split: { servers: 0.5, dms: 0.5, groups: 0 } } })
    expect(screen.getByRole('heading', { level: 3, name: 'No one stood out' })).toBeVisible()
  })
})

describe('OnAirSection', () => {
  it('shows voice totals, the programme and the longest call', () => {
    const container = show(OnAirSection)
    expect(valueOf('In voice')).toHaveTextContent('128 h')
    expect(valueOf('Days on air')).toHaveTextContent('54')
    expect(valueOf('Between 22:00 and 06:00')).toHaveTextContent('41%')
    expect(rowOf('Programme', 'Weekend Crew')).toHaveTextContent('50 h')
    expect(rowOf('Programme', '#lounge')).toHaveTextContent('Night Radio')
    expect(screen.getByText('3.4 h')).toHaveClass('stamp')
    expect(container).toHaveTextContent('12 March 2025')
    expect(screen.getByText('On air')).toHaveClass('stamp', 'stamp-red')
  })

  it('hides the longest call when unknown', () => {
    show(OnAirSection, withActivity({ voice: { ...fixtureActivity.voice!, longest: null } }))
    expect(screen.queryByText('Longest call')).not.toBeInTheDocument()
  })
})

describe('HabitsSection', () => {
  it('counts writing habits with their share of messages', () => {
    show(HabitsSection)
    for (const [label, count, share] of [['Questions', '2,469', '20%'], ['Laughter', '1,111', '9%'], ['Caps lock', '12', '<1%'], ['Links', '300', '2%'], ['GIFs', '45', '<1%']]) {
      const row = rowOf('How you write', label)
      expect(row).toHaveTextContent(count)
      expect(row).toHaveTextContent(share)
    }
  })

  it('draws the message lengths as five labelled bars', () => {
    show(HabitsSection)
    const chart = screen.getByRole('group', { name: 'Messages by length. Most common: 6–20 words with 6,000 messages.' })
    for (const label of ['1', '2–5', '6–20', '21–50', '51+']) expect(within(chart).getByText(label)).toBeInTheDocument()
    expect(within(chart).getByRole('img', { name: '1 word · 100 messages' })).toHaveAttribute('tabindex', '0')
  })

  it('shows all five domains, the most-mentioned person and mention totals', () => {
    show(HabitsSection)
    for (const { domain } of full.habits.topDomains) expect(rowOf('Most linked', domain)).toHaveTextContent(/1,00\d/)
    expect(valueOf('Most mentioned')).toHaveTextContent('Mima')
    expect(valueOf('Most mentioned')).toHaveTextContent('87 mentions')
    expect(valueOf('Mentions of people')).toHaveTextContent('1,500')
    expect(valueOf('Longest message')).toHaveTextContent('1,312 words')
  })

  it('copes without links or mentions', () => {
    show(HabitsSection, { ...full, habits: { ...full.habits, topDomains: [], mostMentioned: null } })
    expect(screen.queryByRole('table', { name: 'Most linked' })).not.toBeInTheDocument()
    expect(screen.queryByText('Most mentioned')).not.toBeInTheDocument()
  })
})

describe('MomentsSection', () => {
  it('shows the first and last message, the peak hour and what was new', () => {
    show(MomentsSection)
    expect(valueOf('First message')).toHaveTextContent('2 January at 09:05')
    expect(valueOf('First message')).toHaveTextContent('#night-radio')
    expect(valueOf('Last message')).toHaveTextContent('30 December at 23:41')
    expect(valueOf('Last message')).toHaveTextContent('Mima')
    expect(valueOf('Peak hour')).toHaveTextContent('09:00')
    expect(valueOf('Peak hour')).toHaveTextContent('12 March 2025 · 1,042 messages in one hour')
    expect(valueOf('New this year')).toHaveTextContent('1 conversation · 2 servers')
  })

  it('draws the longest silence as three stops with dates', () => {
    show(MomentsSection)
    const stops = within(screen.getByRole('list', { name: 'Longest silence' })).getAllByRole('listitem')
    expect(stops.map((stop) => stop.textContent)).toEqual(['Last active1 July 2025', 'Silence38 days', 'Comeback9 August 2025'])
  })

  it('says so when there was no silence', () => {
    show(MomentsSection, { ...full, moments: { ...full.moments, longestSilence: null } })
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.getByText('No silence: you sent something every day between your first and last message.')).toBeVisible()
  })
})

describe('EmojiSection', () => {
  it('ranks message emoji and reactions', () => {
    const container = show(EmojiSection, withActivity({ reactions: { count: 1912, top: [{ value: ':party_blob:', label: ':party_blob:', count: 1300, custom: true }] } }))
    expect(rowOf('In your messages', '🔥')).toHaveTextContent('1,500')
    expect(rowOf('In your messages', ':signal:')).toHaveTextContent('40')
    expect(rowOf('Reactions you added', ':party_blob:')).toHaveTextContent('1,300')
    expect(container).toHaveTextContent('1,540 emoji overall · 0.12 per message')
    expect(container).toHaveTextContent('1,912 reactions overall')
  })

  it('hides reactions when unknown', () => {
    show(EmojiSection, withActivity({ reactions: null }))
    expect(screen.queryByText(/reactions/i)).not.toBeInTheDocument()
  })

  it('says so without emoji or reactions', () => {
    show(EmojiSection, { ...withActivity({ reactions: { count: 0, top: [] } }), topEmojis: [], emojiCount: 0, emojiPerMessage: 0 })
    expect(screen.getByText('No emoji in your messages this year.')).toBeVisible()
    expect(screen.getByText('No reactions added this year.')).toBeVisible()
  })
})

describe('ScreenTimeSection', () => {
  it('shows opens, time in app, devices and community counters', () => {
    show(ScreenTimeSection)
    expect(valueOf('App opens')).toHaveTextContent('2,311')
    expect(valueOf('Time in app')).toHaveTextContent('317 h')
    expect(valueOf('Most opens around')).toHaveTextContent('21:00')
    expect(rowOf('Devices', 'Desktop')).toHaveTextContent('200 h')
    expect(rowOf('Devices', 'Mobile')).toHaveTextContent('108 h')
    expect(valueOf('Slash commands')).toHaveTextContent('41')
    expect(valueOf('Messages edited')).toHaveTextContent('unknown')
    expect(valueOf('Servers you are in now')).toHaveTextContent('17')
  })

  it('shows unknown opens quietly, outside the headline numbers', () => {
    const container = show(ScreenTimeSection, withActivity({ app: { ...fixtureActivity.app, opens: null, busiestOpenHour: null } }))
    expect(valueOf('App opens')).toHaveTextContent('unknown')
    expect(container.querySelector('.kpi-row')).not.toHaveTextContent('unknown')
    expect(screen.queryByText('Most opens around')).not.toBeInTheDocument()
  })

  it('shows no headline row when neither opens nor time are known', () => {
    const container = show(ScreenTimeSection, { ...full, activity: { ...emptyActivity, community: fixtureActivity.community } })
    expect(container.querySelector('.kpi-row')).toBeNull()
    expect(valueOf('Time in app')).toHaveTextContent('unknown')
    expect(screen.getByText('Device time is unknown for this year.')).toBeVisible()
  })

  it('tells recorded zero device time from unknown', () => {
    show(ScreenTimeSection, withActivity({ app: { ...fixtureActivity.app, devices: { desktop: 0, mobile: 0, other: 0 } } }))
    expect(screen.getByText('No device time was recorded this year.')).toBeVisible()
  })
})

describe('AchievementsSection', () => {
  const stamp = (title: string) => screen.getByText(title, { selector: 'strong' }).closest('li')!

  it('stamps unlocked achievements and shows progress on locked ones', () => {
    show(AchievementsSection, { ...full, wordCount: 2500, activity: null })
    expect(stamp('First signal')).toHaveClass('award-unlocked')
    expect(stamp('First signal')).toHaveTextContent('Unlocked')
    expect(stamp('First signal')).toHaveTextContent('Send your first message.')
    expect(stamp('First signal')).not.toHaveTextContent('/')
    expect(stamp('Wordsmith')).toHaveClass('award-locked')
    expect(stamp('Wordsmith')).toHaveTextContent('Locked')
    expect(stamp('Wordsmith')).toHaveTextContent('Write 10,000 words.')
    expect(stamp('Wordsmith')).toHaveTextContent('2,500/10,000')
    const achievements = deriveArchetype({ ...full, wordCount: 2500, activity: null }).achievements
    expect(screen.getAllByRole('listitem')).toHaveLength(achievements.length)
    expect(screen.getByText(`${achievements.filter((item) => item.unlocked).length} of ${achievements.length} unlocked`)).toBeVisible()
  })

  it('locks everything in a quiet year', () => {
    const container = show(AchievementsSection, quiet)
    expect(container.querySelector('.award-unlocked')).toBeNull()
    expect(stamp('First signal')).toHaveTextContent('0/1')
  })
})

describe('ArchetypeSection', () => {
  const unlockHint = 'A new export with activity data unlocks voice, reactions and screen time.'
  const section = { id: 'archetype', index: '12', title: 'Archetype' } as const

  function Harness(props: Partial<SectionProps>) {
    const stats = props.stats ?? full
    const [mascot, setMascot] = useState(defaultMascotFor('balanced-echo', 'test'))
    return <ArchetypeSection section={section} stats={stats} archetype={deriveArchetype(stats)} mascot={mascot} onMascotChange={setMascot} activityStream="analytics" {...props} />
  }

  it('explains the archetype next to the mascot', () => {
    render(<Harness />)
    const archetype = deriveArchetype(full)
    expect(screen.getByRole('heading', { level: 3, name: archetype.title })).toBeVisible()
    for (const text of [archetype.subtitle, archetype.description, ...archetype.explainers]) expect(screen.getByText(text)).toBeVisible()
    expect(screen.getByText(`Level ${archetype.level} · Signal rarity ${archetype.rarity} / 99`)).toBeVisible()
    expect(screen.getByRole('img', { name: 'Your signal mascot' })).toBeInTheDocument()
  })

  it('changes the mascot through the editor', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Star eyes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Color green' }))
    expect(screen.getByTestId('mascot')).toHaveAttribute('data-eyes', 'star')
    expect(screen.getByTestId('mascot')).toHaveAttribute('data-palette', 'green')
  })

  it('calls the private screen and Card Studio handlers', async () => {
    const onOpenPrivate = vi.fn()
    const onOpenStudio = vi.fn()
    render(<Harness onOpenPrivate={onOpenPrivate} onOpenStudio={onOpenStudio} />)
    await userEvent.click(screen.getByRole('button', { name: 'What Discord knows' }))
    expect(onOpenPrivate).toHaveBeenCalledOnce()
    expect(onOpenStudio).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Open Card Studio' }))
    expect(onOpenStudio).toHaveBeenCalledOnce()
  })

  it.each([
    ['the package has no activity stream', { activityStream: null }, true],
    ['the year has no activity', { stats: { ...full, activity: null } }, true],
    ['the year has activity', {}, false],
  ] as const)('handles the unlock hint when %s', (_label, props, shown) => {
    render(<Harness {...props} />)
    expect(screen.queryAllByText(unlockHint)).toHaveLength(shown ? 1 : 0)
  })
})

describe.each([['spaced', longName], ['unbroken', unbrokenName]])('a long %s name', (_label, name) => {
  const long: PeriodStats = {
    ...full,
    topServers: [{ id: 's', label: name, count: 5, kind: 'guild' }],
    topConversations: [{ id: 'c', label: name, count: 5, kind: 'guild', guildName: name }],
    habits: { ...full.habits, mostMentioned: { id: 'p', label: name, count: 3 } },
    moments: { ...full.moments, firstMessage: { ...full.moments.firstMessage!, placeLabel: name } },
    people: { ...full.people, sidekick: { ...full.people.sidekick!, label: name }, crews: [{ ...full.people.crews[0], label: name, members: [name, name] }] },
    activity: { ...fixtureActivity, voice: { ...fixtureActivity.voice!, topPlaces: [{ id: 'v', label: name, count: 60, kind: 'group' }] } },
  }

  it.each([
    ['places', PlacesSection], ['people', PeopleSection], ['on air', OnAirSection], ['habits', HabitsSection], ['moments', MomentsSection],
  ])('is shown in full in %s', (_section, Section) => {
    expect(show(Section, long)).toHaveTextContent(name)
  })

  it('names the sidekick and the crew', () => {
    show(PeopleSection, long)
    expect(screen.getByRole('heading', { level: 3, name })).toBeVisible()
    expect(within(table('Your crews')).getByText(name)).toBeVisible()
  })
})

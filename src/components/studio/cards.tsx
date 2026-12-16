import type { CSSProperties, ReactNode } from 'react'
import type { ArchetypeResult, CardTemplateId, CrewStats, PeriodStats, PersonScore } from '../../domain/rewind'
import { formatDuration, formatStatsDay, formatStatsMonth, messageWord } from '../../domain/format'
import { CARD_PALETTES, presentableStats } from '../../export/cardOptions'
import type { CardOptions } from '../../export/cardOptions'
import { Mascot } from '../mascot/Mascot'

const number = new Intl.NumberFormat('en-GB')
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface Props { stats: PeriodStats; archetype: ArchetypeResult; options: CardOptions }

function Header({ year, label }: { year: number; label: string }) {
  return <header className="card-header"><span className="card-brand">re<i>/</i>wind</span><span>{label}</span><b>{year}</b></header>
}

function Signature({ label, year }: { label: string; year: number }) {
  return <footer className="card-signature"><span>home frequency / {label}</span><span>local rewind · {year}</span></footer>
}

function VolumeFacts({ stats }: { stats: PeriodStats }) {
  return <div className="card-volume-facts"><div><strong>{number.format(stats.messageCount)}</strong><span>{messageWord(stats.messageCount)}</span></div><div><strong>{stats.activeDays}</strong><span>active days</span></div><div><strong>{stats.longestStreak}</strong><span>day streak</span></div></div>
}

function Portrait({ stats, archetype, options }: Props) {
  return <><Header year={stats.year} label="collectible portrait" /><div className="portrait-level"><span>Level {archetype.level}</span><span>Rarity {archetype.rarity} / 99</span></div><div className="portrait-mascot"><Mascot config={options.avatar} decorative /></div><div className="portrait-title"><span>{stats.profile.displayName} / {archetype.subtitle}</span><h1>{archetype.title}</h1><p>{archetype.description}</p></div><VolumeFacts stats={stats} /><Signature year={stats.year} label={stats.topServers[0]?.label ?? stats.topConversations[0]?.label ?? 'your own wave'} /></>
}

function Frequency({ stats, options }: Props) {
  const peak = stats.hourly.reduce((best, count, hour) => count > stats.hourly[best] ? hour : best, 0)
  const max = Math.max(1, ...stats.hourly)
  return <><Header year={stats.year} label="24 hours of signal" /><div className="frequency-intro"><span>Peak hour</span><h1>{String(peak).padStart(2, '0')}:00</h1><p><b>{Math.round(stats.nightRatio * 100)}%</b> of messages between 22:00 and 06:00.</p></div><div className="card-wave" aria-hidden="true">{stats.hourly.map((count, hour) => <div key={hour} className={hour >= 22 || hour < 6 ? 'night' : ''}><i style={{ height: `${Math.max(count ? 2 : 0, count / max * 100)}%` }} /><span>{hour % 4 === 0 ? hour : ''}</span></div>)}</div><div className="frequency-footnote"><div><strong>{number.format(stats.messageCount)}</strong><span>{messageWord(stats.messageCount)} overall</span></div><div className="frequency-avatar"><Mascot config={options.avatar} decorative /></div></div><Signature year={stats.year} label={stats.topServers[0]?.label ?? 'your own wave'} /></>
}

function Orbit({ stats, options }: Props) {
  const places = (stats.topServers.length ? stats.topServers : stats.topConversations).slice(0, 5)
  return <><Header year={stats.year} label="community map" /><div className="orbit-heading"><span>Your year&apos;s gravity</span><h1>Places that kept you in orbit</h1></div><div className="card-orbit-stage"><div className="orbit-ring ring-a" /><div className="orbit-ring ring-b" /><div className="orbit-center"><Mascot config={options.avatar} decorative /><span>{number.format(stats.messageCount)} {messageWord(stats.messageCount)}</span></div>{places.map((place, index) => <div className={`card-orbit-node node-${index}`} key={place.id}><small>{String(index + 1).padStart(2, '0')}</small><strong>{place.label}</strong><span>{number.format(place.count)}</span></div>)}{places.length === 0 && <p className="orbit-empty">Your orbit is quiet this year.</p>}</div><Signature year={stats.year} label={stats.topServers[0]?.label ?? 'your own wave'} /></>
}

function Report({ stats, archetype, options }: Props) {
  const max = Math.max(1, ...stats.monthly)
  const facts = [
    ['Messages sent', number.format(stats.messageCount)],
    ['Words written', number.format(stats.wordCount)],
    ['Active days', number.format(stats.activeDays)],
    ['Longest streak', `${stats.longestStreak} days`],
    ['Emoji', number.format(stats.emojiCount)],
    ['Attachments', number.format(stats.attachmentCount)],
    ['Characters', number.format(stats.characterCount)],
    ['Busiest day', stats.busiestDay ? formatStatsDay(stats.busiestDay.date) : '—'],
    ['Busiest month', stats.busiestMonth ? formatStatsMonth(stats.year, stats.busiestMonth.month) : '—'],
    ['DMs & groups', `${Math.round(stats.dmRatio * 100)}%`],
    ...(stats.activity?.voice ? [['Voice', formatDuration(stats.activity.voice.minutes)]] : []),
    ...(stats.activity?.reactions ? [['Reactions', number.format(stats.activity.reactions.count)]] : []),
  ]
  return <><Header year={stats.year} label="field report" /><div className="report-title"><div><span>{stats.profile.displayName}</span><h1>Your year on record</h1></div><div className="report-avatar"><Mascot config={options.avatar} decorative /></div></div><div className="report-summary"><span>Archetype</span><strong>{archetype.title}</strong><p>{archetype.explainers[0]}</p></div><div className={`report-facts${facts.length > 10 ? ' report-facts-extended' : ''}`}>{facts.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="report-columns"><div><h2>Annual frequency</h2><div className="report-months">{stats.monthly.map((count, index) => <div key={months[index]}><i style={{ height: `${count / max * 100}%` }} /><small>{months[index]}</small></div>)}</div></div><div><h2>Strongest places</h2>{stats.topServers.slice(0, 3).map((server, index) => <div className="report-rank" key={server.id}><span>0{index + 1}</span><strong>{server.label}</strong><small>{number.format(server.count)}</small></div>)}</div></div><Signature year={stats.year} label={stats.topServers[0]?.label ?? 'your own wave'} /></>
}

const plural = (count: number, one: string, many: string) => count === 1 ? one : many

function OnAir({ stats, options }: Props) {
  const voice = stats.activity?.voice
  if (!voice) return null
  const places = voice.topPlaces.slice(0, 3)
  const max = Math.max(1, ...places.map((place) => place.count))
  const night = Math.round(voice.nightShare * 100)
  const total = formatDuration(voice.minutes)
  return <><Header year={stats.year} label="on air schedule" />
    <div className="onair-masthead">
      <div><span className="onair-tally"><i />On air</span><h1 className={total.length > 5 ? 'onair-wide' : undefined}>{total}</h1><p>in voice across {number.format(voice.days)} {plural(voice.days, 'day', 'days')}</p></div>
      <div className="onair-presenter"><Mascot config={options.avatar} decorative /></div>
    </div>
    <ol className="onair-schedule">
      {voice.longest && <li className="onair-slot onair-feature" data-testid="on-air-longest"><span className="onair-time">{formatStatsDay(voice.longest.date)}</span><div><strong>Longest call</strong><small>one unbroken transmission</small></div><b>{formatDuration(voice.longest.minutes)}</b></li>}
      {places.map((place, index) => <li className="onair-slot" data-testid="on-air-place" key={place.id}><span className="onair-time">Channel {String(index + 1).padStart(2, '0')}</span><div><strong>{place.label}</strong><i className="onair-meter"><b style={{ width: `${place.count / max * 100}%` }} /></i></div><b>{formatDuration(place.count)}</b></li>)}
    </ol>
    <div className="onair-night"><div className="onair-dial" aria-hidden="true"><i style={{ width: `${night}%` }} /></div><p><b>{night}%</b> after dark, 22:00 to 06:00</p></div>
    <Signature year={stats.year} label={stats.topServers[0]?.label ?? 'your own wave'} /></>
}

function sidekickLedger(person: PersonScore): Array<[string, string]> {
  const parts: Array<[string, string] | null> = [
    person.dmMessages > 0 ? [number.format(person.dmMessages), `DM ${messageWord(person.dmMessages)}`] : null,
    person.dmVoiceMinutes ? [formatDuration(person.dmVoiceMinutes), 'DM calls'] : null,
    person.mentions > 0 ? [number.format(person.mentions), plural(person.mentions, 'mention', 'mentions')] : null,
    person.groupMessages > 0 ? [number.format(person.groupMessages), `group ${messageWord(person.groupMessages)}`] : null,
    person.groupVoiceMinutes ? [formatDuration(person.groupVoiceMinutes), 'group calls'] : null,
  ]
  return parts.filter((part): part is [string, string] => part !== null)
}

const SEATS = 8
/** Display names run from 2 to 32 characters; step the type down so long ones wrap at words, not mid-word. */
const nameSize = (label: string) => label.length > 16 ? 'name-l' : label.length > 8 ? 'name-m' : undefined

function CrewTable({ crew, alone, showNames }: { crew: CrewStats; alone: boolean; showNames: boolean }) {
  const overflow = crew.members.length > SEATS ? crew.members.length - (SEATS - 1) : 0
  const seated = overflow ? crew.members.slice(0, SEATS - 1) : crew.members
  const facts = [
    `${number.format(crew.messages)} ${messageWord(crew.messages)} from you`,
    crew.voiceMinutes ? `${formatDuration(crew.voiceMinutes)} on calls` : null,
    crew.topMention ? `you mention ${showNames ? crew.topMention : 'one member'} most` : null,
  ].filter((fact): fact is string => fact !== null)
  return <section className={`crew-group${alone ? ' crew-alone' : ''}`} data-testid="crew-group">
    <div className="crew-table">
      <div className="crew-core"><span>Top group</span><strong className={nameSize(crew.label)}>{crew.label}</strong><p>{facts.join(' · ')}</p></div>
      {seated.map((member, index) => <span className={`crew-seat seat-${index}`} data-testid="crew-member" key={`${index}-${member}`}>{member}</span>)}
      {overflow > 0 && <span className={`crew-seat crew-more seat-${SEATS - 1}`}>+{overflow} more</span>}
    </div>
  </section>
}

function Crew({ stats, options }: Props) {
  const { sidekick, crews } = stats.people
  const [crew] = crews
  return <><Header year={stats.year} label="crew sheet" />
    {sidekick && <section className={`crew-sidekick${crew ? '' : ' crew-alone'}`} data-testid="crew-sidekick">
      <div className="crew-sidekick-name"><div><span>Sidekick of the year</span><h1 className={nameSize(sidekick.label)}>{sidekick.label}</h1></div><div className="crew-avatar"><Mascot config={options.avatar} decorative /></div></div>
      <dl className="crew-parts">{sidekickLedger(sidekick).map(([value, label]) => <div key={label}><dt>{value}</dt><dd>{label}</dd></div>)}</dl>
      <p className="crew-why">Counted from what you sent: messages, mentions and calls.</p>
    </section>}
    {crew && <CrewTable crew={crew} alone={!sidekick} showNames={options.showNames} />}
    <Signature year={stats.year} label={stats.topServers[0]?.label ?? 'your own wave'} /></>
}

const COMPOSITIONS: Record<CardTemplateId, (props: Props) => ReactNode> = { portrait: Portrait, frequency: Frequency, orbit: Orbit, report: Report, 'on-air': OnAir, crew: Crew }

export function CardArtwork(props: Props) {
  const { options } = props
  const palette = CARD_PALETTES[options.palette]
  const stats = presentableStats(props.stats, options.showNames)
  const enriched = { ...props, stats }
  const Composition = COMPOSITIONS[options.template]
  const style = { '--card-bg': palette.background, '--card-fg': palette.foreground, '--card-accent': palette.accent, '--card-secondary': palette.secondary, '--card-ink': palette.ink } as CSSProperties
  return <article className={`rewind-card card-${options.template} card-${options.format}`} style={style} data-testid="card-artwork" data-template={options.template} data-format={options.format}><Composition {...enriched} /></article>
}

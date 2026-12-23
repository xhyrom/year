import type { CSSProperties, ReactNode } from 'react'
import type { ArchetypeResult, CardFormat, CardTemplateId, CrewStats, PeriodStats, PersonScore } from '../../domain/rewind'
import { formatCount, formatDuration, formatHour, formatPercent, formatStatsDay, formatStatsMonth, messageWord } from '../../domain/format'
import type { MascotConfig } from '../../domain/mascot'
import { CARD_PALETTES, presentableStats } from '../../export/cardOptions'
import type { CardOptions } from '../../export/cardOptions'
import { Mascot } from '../mascot/Mascot'

const number = new Intl.NumberFormat('en-GB')
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const twoDigits = (value: number) => String(value).padStart(2, '0')
const plural = (count: number, one: string, many: string) => count === 1 ? one : many
const isNight = (hour: number) => hour >= 22 || hour < 6
/** Servers lead; someone who only writes in DMs still gets their places. */
const topPlaces = (stats: PeriodStats) => stats.topServers.length ? stats.topServers : stats.topConversations

/** Names can run to 100 characters; step the type down so long ones wrap instead of overflowing. */
function nameSize(label: string): string | undefined {
  if (label.length > 32) return 'name-xl'
  if (label.length > 16) return 'name-l'
  return label.length > 8 ? 'name-m' : undefined
}

/** A word's length in average letters: capitals are wider, and M and W wider still. */
const wordWidth = (word: string) => Array.from(word).reduce((width, letter) => width + (/[MWmw]/.test(letter) ? 1.8 : /\p{Lu}/u.test(letter) ? 1.35 : 1), 0)

/** For the CSS that shrinks a name until its longest unbreakable word fits on one line. */
function wordFit(label: string): CSSProperties {
  return { '--longest-word': Math.max(1, ...label.split(/[\s-]+/).map(wordWidth)) } as CSSProperties
}

interface Props { stats: PeriodStats; archetype: ArchetypeResult; options: CardOptions }

/** The ink frame with a printer's registration mark on each corner. */
function PrintFrame() {
  return <div className="card-frame" aria-hidden="true">
    {['tl', 'tr', 'bl', 'br'].map((corner) => <svg key={corner} className={`card-mark mark-${corner}`} viewBox="0 0 48 48"><circle cx="24" cy="24" r="13" /><path d="M24 0V48M0 24H48" /></svg>)}
  </div>
}

function Header({ year, label }: { year: number; label: string }) {
  return <header className="card-header"><span className="card-brand">re<i>/</i>wind</span><span>{label}</span><b>{year}</b></header>
}

function Signature({ stats }: { stats: PeriodStats }) {
  return <footer className="card-signature"><span>home frequency / {topPlaces(stats)[0]?.label ?? 'your own wave'}</span><span>local rewind · {stats.year}</span></footer>
}

/** The mascot as a perforated postage stamp. */
function MascotStamp({ avatar, children }: { avatar: MascotConfig; children?: ReactNode }) {
  return <div className="card-stamp"><Mascot config={avatar} decorative />{children}</div>
}

// html-to-image drops stylesheet rules on shapes inside an SVG, so anything they do not
// inherit from the <svg> itself has to be inline, or the PNG would differ from the preview.
const POSTMARK_FACE: CSSProperties = { fill: 'var(--card-bg)' }
const POSTMARK_YEAR: CSSProperties = { fill: 'var(--card-accent)', stroke: 'none', fontSize: 52, fontWeight: 800, fontStretch: '70%' }
const LEAD_ROUTE: CSSProperties = { stroke: 'var(--card-accent)' }
const STOP_RING: CSSProperties = { fill: 'var(--card-bg)', strokeWidth: 6 }
const STOP_NUMBER: CSSProperties = { fill: 'var(--card-fg)', stroke: 'none', fontSize: 27, fontWeight: 800, fontStretch: '80%' }

function Postmark({ year }: { year: number }) {
  return <svg className="portrait-postmark" viewBox="0 0 320 180" aria-hidden="true">
    <circle cx="90" cy="90" r="84" style={POSTMARK_FACE} /><circle cx="90" cy="90" r="58" />
    <path d="M176 48q18-14 36 0t36 0 36 0 36 0M182 76q18-14 36 0t36 0 36 0 30-4M182 104q18-14 36 0t36 0 36 0 30-4M176 132q18-14 36 0t36 0 36 0 36 0" />
    <text x="90" y="108" textAnchor="middle" style={POSTMARK_YEAR}>{year}</text>
  </svg>
}

function Portrait({ stats, archetype, options }: Props) {
  return <>
    <Header year={stats.year} label="broadcast ticket" />
    <div className="portrait-main">
      <div className="portrait-art"><MascotStamp avatar={options.avatar}><p><span>Level {archetype.level}</span><span>Rarity {archetype.rarity} / 99</span></p></MascotStamp><Postmark year={stats.year} /></div>
      <div className="portrait-title"><span>{stats.profile.displayName}</span><h1>{archetype.title}</h1><b>{archetype.subtitle}</b><p>{archetype.description}</p></div>
    </div>
    <div className="portrait-tear" aria-hidden="true" />
    <dl className="card-volume-facts">
      <div><dt>{number.format(stats.messageCount)}</dt><dd>{messageWord(stats.messageCount)}</dd></div>
      <div><dt>{number.format(stats.activeDays)}</dt><dd>active {plural(stats.activeDays, 'day', 'days')}</dd></div>
      <div><dt>{number.format(stats.longestStreak)}</dt><dd>day streak</dd></div>
    </dl>
    <Signature stats={stats} />
  </>
}

function Frequency({ stats, options }: Props) {
  const quiet = stats.messageCount === 0
  const peak = stats.hourly.reduce((best, count, hour) => count > stats.hourly[best] ? hour : best, 0)
  const max = Math.max(1, ...stats.hourly)
  return <>
    <Header year={stats.year} label="24-hour timetable" />
    <div className="frequency-intro">
      <div>{quiet
        ? <h1 className="frequency-quiet">No messages this year</h1>
        : <><span>Peak hour</span><h1>{formatHour(peak)}</h1><p><b>{formatPercent(stats.nightRatio)}</b> of messages between 22:00 and 06:00</p></>}</div>
      <MascotStamp avatar={options.avatar} />
    </div>
    <div className="frequency-wave" aria-hidden="true">{stats.hourly.map((count, hour) => <div key={hour} className={isNight(hour) ? 'night' : undefined}>{count > 0 && <i style={{ height: `${Math.max(3, count / max * 100)}%` }} />}<span>{twoDigits(hour)}</span></div>)}</div>
    <p className="frequency-key"><span className="night"><i />after dark</span><span><i />daytime</span><b>{number.format(stats.messageCount)} {messageWord(stats.messageCount)}</b></p>
    <ol className="frequency-hours">{stats.hourly.map((count, hour) => <li key={hour} data-testid="frequency-hour" className={!quiet && hour === peak ? 'is-peak' : undefined}><span>{twoDigits(hour)}</span><b>{number.format(count)}</b></li>)}</ol>
    <Signature stats={stats} />
  </>
}

const MAP_WIDTH = 928
interface RouteMap {
  height: number
  /** Vertical centre and half-width of the mascot's stamp. */
  hub: number
  radius: number
  /** Heights of the two upper stops, the two lower stops and the terminus. */
  stops: [number, number, number, number, number]
}
const ROUTE_MAPS: Record<CardFormat, RouteMap> = {
  story: { height: 1230, hub: 570, radius: 175, stops: [60, 190, 850, 930, 910] },
  portrait: { height: 800, hub: 345, radius: 135, stops: [30, 90, 520, 570, 560] },
  square: { height: 590, hub: 215, radius: 105, stops: [26, 60, 366, 396, 386] },
}

/** Which slots to use for a given number of places, so that a short route still spans the map. */
const ROUTE_SLOTS = [[], [0], [0, 3], [0, 1, 4], [0, 1, 2, 3], [0, 1, 2, 3, 4]]

/** Slots 0 and 2 lie left of the hub, 1 and 3 right; slot 4 is the terminus straight below. */
function routeStop(map: RouteMap, slot: number) {
  const y = map.stops[slot]
  if (slot === 4) return { x: MAP_WIDTH / 2, y, side: 'middle', path: `M${MAP_WIDTH / 2} ${map.hub}V${y}` }
  const right = slot % 2 === 1
  const x = right ? MAP_WIDTH - 24 : 24
  const inward = right ? -1 : 1
  const start = MAP_WIDTH / 2 - inward * 70
  const bend = 60
  const vertical = y < map.hub ? 1 : -1
  return { x, y, side: right ? 'right' : 'left', path: `M${start} ${map.hub}V${y + vertical * bend}L${start - inward * bend} ${y}H${x}` }
}

function Orbit({ stats, options }: Props) {
  const places = topPlaces(stats).slice(0, 5)
  const map = ROUTE_MAPS[options.format]
  const max = Math.max(1, ...places.map((place) => place.count))
  const stops = places.map((place, index) => ({ place, ...routeStop(map, ROUTE_SLOTS[places.length][index]) }))
  return <>
    <Header year={stats.year} label="route map" />
    <div className="orbit-heading"><h1>Places that kept you in orbit</h1><p>{number.format(stats.messageCount)} {messageWord(stats.messageCount)}{places.length > 0 && <>, {formatCount(places.length, 'top stop')}. Thicker lines carry more.</>}</p></div>
    <div className="orbit-map" style={{ height: map.height }}>
      <svg className="orbit-routes" viewBox={`0 0 ${MAP_WIDTH} ${map.height}`} aria-hidden="true">
        {stops.map(({ place, path }, index) => <path key={place.id} d={path} strokeWidth={8 + place.count / max * 18} style={index === 0 ? LEAD_ROUTE : undefined} />)}
        {stops.map(({ place, x, y }, index) => <g key={place.id}><circle cx={x} cy={y} r="22" style={STOP_RING} /><text x={x} y={y + 9} textAnchor="middle" style={STOP_NUMBER}>{index + 1}</text></g>)}
      </svg>
      <div className="orbit-hub" style={{ top: map.hub - map.radius, width: map.radius * 2 }}><MascotStamp avatar={options.avatar} /></div>
      {stops.map(({ place, side, y }) => <div key={place.id} className={`orbit-stop stop-${side}`} data-testid="orbit-stop" style={{ top: y + 32 }}><strong className={nameSize(place.label)} style={wordFit(place.label)}>{place.label}</strong><span>{number.format(place.count)}</span></div>)}
      {places.length === 0 && <p className="orbit-empty" style={{ top: map.hub + map.radius + 40 }}>Your orbit is quiet this year.</p>}
    </div>
    <Signature stats={stats} />
  </>
}

function Report({ stats, archetype, options }: Props) {
  const max = Math.max(1, ...stats.monthly)
  const places = topPlaces(stats).slice(0, options.format === 'story' ? 5 : 3)
  const facts = [
    ['Messages sent', number.format(stats.messageCount)],
    ['Words written', number.format(stats.wordCount)],
    ['Active days', number.format(stats.activeDays)],
    ['Longest streak', formatCount(stats.longestStreak, 'day')],
    ['Emoji', number.format(stats.emojiCount)],
    ['Attachments', number.format(stats.attachmentCount)],
    ['Characters', number.format(stats.characterCount)],
    ['Busiest day', stats.busiestDay ? formatStatsDay(stats.busiestDay.date) : '—'],
    ['Busiest month', stats.busiestMonth ? formatStatsMonth(stats.year, stats.busiestMonth.month) : '—'],
    ['DMs & groups', formatPercent(stats.dmRatio)],
    ...(stats.activity?.voice ? [['Voice', formatDuration(stats.activity.voice.minutes)]] : []),
    ...(stats.activity?.reactions ? [['Reactions', number.format(stats.activity.reactions.count)]] : []),
  ]
  return <>
    <Header year={stats.year} label="field report" />
    <div className="report-title"><div><span>{stats.profile.displayName}</span><h1>Your year on record</h1></div><MascotStamp avatar={options.avatar} /></div>
    <div className="report-summary"><strong>{archetype.title}</strong><p>{archetype.explainers[0]}</p></div>
    <dl className="report-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="report-columns">
      <div><h2>Messages by month</h2><div className="report-months">{stats.monthly.map((count, index) => <div key={months[index]}><i style={{ '--share': count / max } as CSSProperties} /><small>{months[index]}</small></div>)}</div></div>
      {places.length > 0 && <div className="report-places"><h2>Strongest places</h2>{places.map((place, index) => <div className="report-rank" key={place.id}><span>{index + 1}</span><strong>{place.label}</strong><b>{number.format(place.count)}</b></div>)}</div>}
    </div>
    <Signature stats={stats} />
  </>
}

function OnAir({ stats, options }: Props) {
  const voice = stats.activity?.voice
  if (!voice) return null
  const places = voice.topPlaces.slice(0, 3)
  const max = Math.max(1, ...places.map((place) => place.count))
  const total = formatDuration(voice.minutes)
  return <>
    <Header year={stats.year} label="programme schedule" />
    <div className="onair-masthead">
      <div><span className="onair-tally">On air</span><h1 className={total.length > 5 ? 'onair-wide' : undefined}>{total}</h1><p>in voice across {formatCount(voice.days, 'day')}</p></div>
      <MascotStamp avatar={options.avatar} />
    </div>
    <ol className="onair-schedule">
      {voice.longest && <li className="onair-slot onair-feature" data-testid="on-air-longest"><span className="onair-time">{formatStatsDay(voice.longest.date)}</span><div><strong>Longest call</strong><small>one unbroken transmission</small></div><b>{formatDuration(voice.longest.minutes)}</b></li>}
      {places.map((place, index) => <li className="onair-slot" data-testid="on-air-place" key={place.id}><span className="onair-time">Channel {twoDigits(index + 1)}</span><div><strong className={nameSize(place.label)}>{place.label}</strong><i className="onair-meter"><i style={{ width: `${place.count / max * 100}%` }} /></i></div><b>{formatDuration(place.count)}</b></li>)}
    </ol>
    <div className="onair-night"><p><b>{formatPercent(voice.nightShare)}</b> after dark, 22:00 to 06:00</p><div className="onair-dial" aria-hidden="true"><i style={{ width: `${voice.nightShare * 100}%` }} /></div></div>
    <Signature stats={stats} />
  </>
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

const ROSTER_ROWS = 8

function CrewRoster({ crew, showNames }: { crew: CrewStats; showNames: boolean }) {
  const overflow = crew.members.length > ROSTER_ROWS ? crew.members.length - (ROSTER_ROWS - 1) : 0
  const listed = overflow ? crew.members.slice(0, ROSTER_ROWS - 1) : crew.members
  const facts = [
    `${number.format(crew.messages)} ${messageWord(crew.messages)} from you`,
    crew.voiceMinutes ? `${formatDuration(crew.voiceMinutes)} on calls` : null,
    crew.topMention ? `you mention ${showNames ? crew.topMention : 'one member'} most` : null,
  ].filter((fact): fact is string => fact !== null)
  return <section className="crew-group" data-testid="crew-group">
    <div className="crew-group-head"><span>Top group</span><strong className={nameSize(crew.label)}>{crew.label}</strong><p>{facts.join(' · ')}</p></div>
    <ol className={`crew-roster${crew.members.length <= 4 ? ' crew-roster-short' : ''}`}>
      {listed.map((member, index) => <li key={`${index}-${member}`}><span>{twoDigits(index + 1)}</span><strong data-testid="crew-member">{member}</strong></li>)}
      {overflow > 0 && <li className="crew-more"><span>+</span><strong>{overflow} more</strong></li>}
    </ol>
  </section>
}

function Crew({ stats, options }: Props) {
  const { sidekick, crews } = stats.people
  const [crew] = crews
  return <>
    <Header year={stats.year} label="crew roster" />
    {sidekick && <section className="crew-sidekick" data-testid="crew-sidekick">
      <div className="crew-sidekick-name"><div><span>Sidekick of the year</span><h1 className={nameSize(sidekick.label)} style={wordFit(sidekick.label)}>{sidekick.label}</h1></div><MascotStamp avatar={options.avatar} /></div>
      <dl className="crew-parts">{sidekickLedger(sidekick).map(([value, label]) => <div key={label}><dt>{value}</dt><dd>{label}</dd></div>)}</dl>
      <p className="crew-why">Counted from what you sent: messages, mentions and calls.</p>
    </section>}
    {!sidekick && <div className="crew-lone-stamp"><MascotStamp avatar={options.avatar} /></div>}
    {crew && <CrewRoster crew={crew} showNames={options.showNames} />}
    <Signature stats={stats} />
  </>
}

const COMPOSITIONS: Record<CardTemplateId, (props: Props) => ReactNode> = { portrait: Portrait, frequency: Frequency, orbit: Orbit, report: Report, 'on-air': OnAir, crew: Crew }

export function CardArtwork(props: Props) {
  const { options } = props
  const palette = CARD_PALETTES[options.palette]
  const stats = presentableStats(props.stats, options.showNames)
  const Composition = COMPOSITIONS[options.template]
  const style = {
    '--card-bg': palette.background, '--card-fg': palette.foreground, '--card-accent': palette.accent, '--card-secondary': palette.secondary, '--card-ink': palette.ink,
    // Text on an ink block: whichever of the two card colours is not the ink itself.
    '--card-on-ink': palette.ink === palette.foreground ? palette.background : palette.foreground,
  } as CSSProperties
  return <article className={`rewind-card card-${options.template}`} style={style} data-testid="card-artwork" data-template={options.template} data-format={options.format}><PrintFrame /><Composition {...props} stats={stats} /></article>
}

import type { CSSProperties } from 'react'
import type { ArchetypeResult, PeriodStats } from '../../domain/rewind'
import { formatStatsDay, formatStatsMonth, messageWord } from '../../domain/format'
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
  ]
  return <><Header year={stats.year} label="field report" /><div className="report-title"><div><span>{stats.profile.displayName}</span><h1>Your year on record</h1></div><div className="report-avatar"><Mascot config={options.avatar} decorative /></div></div><div className="report-summary"><span>Archetype</span><strong>{archetype.title}</strong><p>{archetype.explainers[0]}</p></div><div className="report-facts">{facts.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="report-columns"><div><h2>Annual frequency</h2><div className="report-months">{stats.monthly.map((count, index) => <div key={months[index]}><i style={{ height: `${count / max * 100}%` }} /><small>{months[index]}</small></div>)}</div></div><div><h2>Strongest places</h2>{stats.topServers.slice(0, 3).map((server, index) => <div className="report-rank" key={server.id}><span>0{index + 1}</span><strong>{server.label}</strong><small>{number.format(server.count)}</small></div>)}</div></div><Signature year={stats.year} label={stats.topServers[0]?.label ?? 'your own wave'} /></>
}

export function CardArtwork(props: Props) {
  const { options } = props
  const palette = CARD_PALETTES[options.palette]
  const stats = presentableStats(props.stats, options.showNames)
  const enriched = { ...props, stats }
  const style = { '--card-bg': palette.background, '--card-fg': palette.foreground, '--card-accent': palette.accent, '--card-secondary': palette.secondary, '--card-ink': palette.ink } as CSSProperties
  return <article className={`rewind-card card-${options.template} card-${options.format}`} style={style} data-testid="card-artwork" data-template={options.template} data-format={options.format}>{options.template === 'portrait' ? <Portrait {...enriched} /> : options.template === 'frequency' ? <Frequency {...enriched} /> : options.template === 'orbit' ? <Orbit {...enriched} /> : <Report {...enriched} />}</article>
}

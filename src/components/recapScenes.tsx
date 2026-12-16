import { LockKeyhole, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import type { MascotConfig as DomainMascotConfig } from '../domain/mascot'
import { formatDuration, formatStatsDay, formatStatsMonth, messageWord } from '../domain/format'
import type { ArchetypeResult as RewindArchetype, PeriodStats } from '../domain/rewind'
import { Mascot } from './mascot/Mascot'
import { MascotEditor } from './mascot/MascotEditor'
import { hasVoice } from './sceneList'
import type { SceneId } from './sceneList'
import { HabitsScene } from './scenes/HabitsScene'
import { MomentsScene } from './scenes/MomentsScene'
import { OnAirScene } from './scenes/OnAirScene'
import { PeopleScene } from './scenes/PeopleScene'
import { ScreenTimeScene } from './scenes/ScreenTimeScene'

const number = new Intl.NumberFormat('en-GB')
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export interface SceneProps {
  stats: PeriodStats
  archetype: RewindArchetype
  mascot: DomainMascotConfig
  onMascotChange: (config: DomainMascotConfig) => void
  warnings: string[]
  activityStream: 'analytics' | 'reporting' | null
  onOpenPrivate: () => void
}

function EmptyNote() { return <p className="empty-note">This year is quiet so far.</p> }

/** What the opening leads with: messages, else voice hours, app opens or reactions. */
function openingLead(stats: PeriodStats): string | null {
  if (stats.messageCount > 0) return `${number.format(stats.messageCount)} ${messageWord(stats.messageCount)}`
  const activity = stats.activity
  if (hasVoice(activity)) return `${formatDuration(activity.voice.minutes)} in voice`
  if (activity?.app.opens) return `${number.format(activity.app.opens)} app ${activity.app.opens === 1 ? 'open' : 'opens'}`
  if (activity?.reactions?.count) return `${number.format(activity.reactions.count)} ${activity.reactions.count === 1 ? 'reaction' : 'reactions'}`
  return null
}

function WarningNote({ warnings }: { warnings: string[] }) {
  const [open, setOpen] = useState(false)
  if (!warnings.length) return null
  return <div className="warning-note"><button type="button" aria-expanded={open} aria-controls="package-warnings" onClick={() => setOpen((value) => !value)}>Some parts of this package could not be read <small>{open ? 'hide' : `show ${warnings.length}`}</small></button><ul id="package-warnings" hidden={!open}>{warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}</ul></div>
}

function Opening({ stats, mascot, warnings }: SceneProps) {
  const lead = openingLead(stats)
  return <div className="scene opening-scene" data-testid="scene-opening"><div className="opening-copy"><p className="scene-index">Get ready for your own frequency</p><h1>Your {stats.year}<br /> is on the air.</h1><p className="scene-lead">Messages, places and little patterns that made your year entirely yours.</p><div className="opening-signal"><span><i /> signal captured</span><strong>{lead ?? 'A quiet year on the air.'}</strong></div><WarningNote warnings={warnings} /></div><div className="opening-mascot"><span className="hand-note">this is you /<br />tuned differently</span><Mascot config={mascot} decorative /></div></div>
}

function Volume({ stats }: SceneProps) {
  const max = Math.max(1, ...stats.monthly)
  const average = stats.activeDays ? Math.round(stats.messageCount / stats.activeDays) : 0
  return <div className="scene volume-scene"><div className="scene-heading"><p className="scene-index">Annual volume</p><h2>Your signal, in numbers</h2><p>No estimates. Your own sent messages from the selected year.</p></div><div className="volume-number"><strong>{number.format(stats.messageCount)}</strong><span>{messageWord(stats.messageCount)}</span></div><div className="volume-facts"><div><strong>{number.format(stats.wordCount)}</strong><span>words</span></div><div><strong>{number.format(stats.activeDays)}</strong><span>active days</span></div><div><strong>{number.format(average)}</strong><span>messages per active day</span></div><div><strong>{number.format(stats.characterCount)}</strong><span>characters</span></div></div><div className="volume-highlight"><span>Busiest month</span><strong>{stats.busiestMonth ? formatStatsMonth(stats.year, stats.busiestMonth.month) : '—'}</strong><small>{stats.busiestMonth ? `${number.format(stats.busiestMonth.count)} ${messageWord(stats.busiestMonth.count)}` : 'no data'}</small></div><div className="month-track" aria-label="Activity by month">{stats.monthly.map((count, month) => <div key={monthNames[month]}><span style={{ height: `${count / max * 100}%` }} title={`${monthNames[month]}: ${count}`} /><small>{monthNames[month]}</small></div>)}</div>{stats.messageCount === 0 && <EmptyNote />}</div>
}

function Places({ stats }: SceneProps) {
  const max = Math.max(1, ...stats.topConversations.map((item) => item.count))
  return <div className="scene places-scene"><div className="scene-heading"><p className="scene-index">Your map</p><h2>Where your year happened</h2><p>{stats.uniqueConversations} active conversations across {stats.uniqueServers} servers.</p></div><p className="dm-share" data-testid="places-split"><span><strong>{Math.round(stats.people.split.servers * 100)}%</strong> in servers</span><span><strong>{Math.round(stats.people.split.dms * 100)}%</strong> in direct messages</span><span><strong>{Math.round(stats.people.split.groups * 100)}%</strong> in group chats</span></p><div className="place-orbit" aria-hidden="true"><span /><span /><div><strong>{stats.topServers[0]?.label ?? 'No server'}</strong><small>strongest community</small></div></div><div className="place-rankings"><div><h3>Top servers</h3>{stats.topServers.length ? stats.topServers.slice(0, 4).map((item, index) => <div className="rank-row" key={item.id}><span>{String(index + 1).padStart(2, '0')}</span><strong>{item.label}</strong><small>{number.format(item.count)}</small></div>) : <p className="quiet-copy">No server activity.</p>}</div><div><h3>Frequent conversations</h3>{stats.topConversations.slice(0, 4).map((item) => <div className="place-bar" key={item.id}><div><span>{item.label}</span><small>{number.format(item.count)}</small></div><i style={{ width: `${item.count / max * 100}%` }} /></div>)}</div></div></div>
}

function Rhythm({ stats }: SceneProps) {
  const max = Math.max(1, ...stats.hourly)
  const peak = stats.hourly.reduce((best, count, hour) => count > stats.hourly[best] ? hour : best, 0)
  const formattedPeak = `${String(peak).padStart(2, '0')}:00`
  return <div className="scene rhythm-scene"><div className="scene-heading"><p className="scene-index">Daily rhythm</p><h2>When you are loudest</h2></div><div className="rhythm-feature"><div><span>strongest signal</span><strong>{formattedPeak}</strong></div><p><b>{Math.round(stats.nightRatio * 100)}%</b> of your messages were sent between 22:00 and 06:00.</p></div><div className="rhythm-highlight"><span>Busiest day</span><strong>{stats.busiestDay ? formatStatsDay(stats.busiestDay.date) : '—'}</strong><small>{stats.busiestDay ? `${number.format(stats.busiestDay.count)} ${messageWord(stats.busiestDay.count)}` : 'no data'}</small></div><div className="frequency-chart" aria-label="Messages by hour">{stats.hourly.map((count, hour) => <div key={hour}><span className={hour >= 22 || hour < 6 ? 'night-bar' : ''} style={{ height: `${Math.max(count ? 4 : 0, count / max * 100)}%` }} title={`${hour}:00 — ${count} ${messageWord(count)}`} /><small>{hour % 6 === 0 ? hour : ''}</small></div>)}</div><div className="weekday-line">{weekdays.map((day, index) => <div key={day}><span>{day}</span><i><b style={{ width: `${stats.weekdays[index] / Math.max(1, ...stats.weekdays) * 100}%` }} /></i><small>{stats.weekdays[index]}</small></div>)}</div></div>
}

function EmojiScene({ stats }: SceneProps) {
  const reactions = stats.activity?.reactions ?? null
  const own = stats.topEmojis.length ? <><div className="emoji-hero"><span>{stats.topEmojis[0].label}</span><div><strong>{number.format(stats.topEmojis[0].count)}×</strong><small>most-used signal</small></div></div><div className="emoji-runners">{stats.topEmojis.slice(1, reactions ? 4 : 6).map((item, index) => <div key={item.value}><span>{item.label}</span><strong>{number.format(item.count)}×</strong><small>#{index + 2}</small></div>)}</div><p className="emoji-total">{number.format(stats.emojiCount)} emoji overall · {stats.emojiPerMessage.toFixed(2)} per message</p></> : <div className="empty-emoji"><span>∅</span><h3>A year without emoji</h3><p>No Unicode or custom emoji were found in your sent messages.</p></div>
  return <div className={`scene emoji-scene${reactions ? ' has-reactions' : ''}`} data-testid="scene-emoji"><div className="scene-heading"><p className="scene-index">Language without words</p><h2>Your emoji alphabet</h2><p>{reactions ? 'Emoji you typed, and the reactions you added to other messages.' : 'Emoji in your own message content, not reactions you received.'}</p></div><div className="emoji-own">{own}</div>{reactions && <div className="reaction-column"><h3>Reactions</h3><p className="reaction-total"><strong>{number.format(reactions.count)}</strong> reactions added</p>{reactions.top.length ? reactions.top.slice(0, 5).map((item, index) => <div className="rank-row" key={item.value}><span>{String(index + 1).padStart(2, '0')}</span><strong>{item.label}</strong><small>{number.format(item.count)}×</small></div>) : <p className="quiet-copy">No single reaction stood out.</p>}</div>}</div>
}

function Achievements({ stats, archetype }: SceneProps) {
  return <div className="scene achievements-scene"><div className="scene-heading"><p className="scene-index">Activity badges</p><h2>Things you kept going</h2><p>Progress comes from your metrics, not comparisons with other people.</p></div><div className="achievement-layout"><div className="level-stamp"><Sparkles size={24} aria-hidden="true" /><span>Level</span><strong>{archetype.level}</strong><small>Signal rarity {archetype.rarity} / 99</small></div><div className="achievement-list">{archetype.achievements.map((achievement) => { const percent = Math.min(100, achievement.target ? achievement.progress / achievement.target * 100 : 0); return <div className={`achievement-row${achievement.unlocked ? ' is-unlocked' : ''}`} key={achievement.id}><div className="achievement-icon">{achievement.unlocked ? '✦' : <LockKeyhole size={17} aria-hidden="true" />}</div><div><strong>{achievement.title}</strong><p>{achievement.description}</p><i><span style={{ width: `${percent}%` }} /></i></div><small>{number.format(achievement.progress)} / {number.format(achievement.target)}</small></div> })}</div></div>{openingLead(stats) === null && <EmptyNote />}</div>
}

function ArchetypeScene({ stats, archetype, mascot, onMascotChange, activityStream, onOpenPrivate }: SceneProps) {
  return <div className="scene archetype-scene"><div className="archetype-reveal"><div className="archetype-copy"><p className="scene-index">Your final archetype</p><h2>{archetype.title}</h2><h3>{archetype.subtitle}</h3><p>{archetype.description}</p><div className="archetype-reasons">{archetype.explainers.map((explainer) => <span key={explainer}>↳ {explainer}</span>)}</div><div className="archetype-stats"><div><span>Level</span><strong>{archetype.level}</strong></div><div><span>Rarity</span><strong>{archetype.rarity}<small>/99</small></strong></div><div><span>Longest streak</span><strong>{stats.longestStreak}<small>days</small></strong></div></div><p className="archetype-disclaimer">A playful interpretation of your statistics, not a personality test.</p><div className="archetype-next"><button className="button button-quiet" type="button" onClick={onOpenPrivate}>What Discord knows</button>{(activityStream === null || stats.activity === null) && <p>A new export with activity data unlocks voice, reactions and screen time.</p>}</div></div><div className="archetype-mascot"><Mascot config={mascot} /></div></div><div className="customize-row"><div><p className="scene-index">Tune your own signal</p><h3>Your mascot, your rules.</h3><p>Changes carry over to every export card immediately.</p></div><MascotEditor config={mascot} onChange={onMascotChange} /></div></div>
}

const sceneComponents: Record<SceneId, (props: SceneProps) => ReactNode> = {
  opening: Opening,
  volume: Volume,
  places: Places,
  people: PeopleScene,
  rhythm: Rhythm,
  'on-air': OnAirScene,
  habits: HabitsScene,
  moments: MomentsScene,
  emoji: EmojiScene,
  'screen-time': ScreenTimeScene,
  achievements: Achievements,
  archetype: ArchetypeScene,
}

export function RecapScene({ scene, ...props }: SceneProps & { scene: SceneId }) {
  const Scene = sceneComponents[scene]
  return <Scene {...props} />
}

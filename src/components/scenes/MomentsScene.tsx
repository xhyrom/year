import { formatStatsDay, messageWord } from '../../domain/format'
import type { MomentPlace } from '../../domain/rewind'
import type { SceneProps } from '../recapScenes'

const number = new Intl.NumberFormat('en-GB')
const stamp = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

function formatStamp(timestamp: string): string {
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? '—' : stamp.format(date)
}

function Marker({ title, place }: { title: string; place: MomentPlace | null }) {
  return <div className="moment-marker"><span>{title}</span>{place ? <><strong>{formatStamp(place.timestamp)}</strong><small>{place.placeLabel}</small></> : <strong>—</strong>}</div>
}

export function MomentsScene({ stats }: SceneProps) {
  const { firstMessage, lastMessage, peakHour, longestSilence, newConversations, newServers } = stats.moments

  return (
    <div className="scene moments-scene" data-testid="scene-moments">
      <div className="scene-heading"><p className="scene-index">Moments</p><h2>When it happened</h2><p>The edges of your year and the hour it ran hottest.</p></div>
      <div className="moment-timeline">
        <Marker title="First message" place={firstMessage} />
        <div className="moment-peak">{peakHour ? <><span>Peak hour</span><strong>{hourLabel(peakHour.hour)}</strong><small>{formatStatsDay(peakHour.date)} · {number.format(peakHour.count)} {messageWord(peakHour.count)} in one hour</small></> : <><span>Peak hour</span><strong>—</strong></>}</div>
        <Marker title="Last message" place={lastMessage} />
      </div>
      <div className="moment-silence">
        {longestSilence ? <><strong>{number.format(longestSilence.days)} {longestSilence.days === 1 ? 'day' : 'days'}</strong><p>of silence after {formatStatsDay(longestSilence.lastActive)}. You came back on {formatStatsDay(longestSilence.comeback)}.</p></> : <><strong>No silence</strong><p>You sent something every day between your first and last message.</p></>}
      </div>
      <p className="moment-new">{number.format(newConversations)} new {newConversations === 1 ? 'conversation' : 'conversations'} · {number.format(newServers)} new {newServers === 1 ? 'server' : 'servers'} this year</p>
    </div>
  )
}

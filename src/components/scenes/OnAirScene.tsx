import { formatDuration, formatStatsDay } from '../../domain/format'
import type { SceneProps } from '../recapScenes'
import { hasVoice } from '../sceneList'

const number = new Intl.NumberFormat('en-GB')

export function OnAirScene({ stats }: SceneProps) {
  if (!hasVoice(stats.activity)) return null
  const { voice } = stats.activity
  const max = Math.max(1, ...voice.topPlaces.map((place) => place.count))
  const [hours, unit] = formatDuration(voice.minutes).split(' ')

  return (
    <div className="scene on-air-scene" data-testid="scene-on-air">
      <div className="scene-heading"><p className="scene-index">On air</p><h2>Your voice, in hours</h2><p>Time connected to voice channels and calls, from Discord's own activity log.</p></div>
      <div className="on-air-total"><strong>{hours}</strong> <span>{unit} in voice <small>across {number.format(voice.days)} {voice.days === 1 ? 'day' : 'days'} · {Math.round(voice.nightShare * 100)}% after 22:00</small></span></div>
      <div className="on-air-longest"><span>Longest call</span><strong>{voice.longest ? formatDuration(voice.longest.minutes) : '—'}</strong><small>{voice.longest ? formatStatsDay(voice.longest.date) : 'no single call recorded'}</small></div>
      <div className="on-air-schedule">
        <h3>Where you talked</h3>
        {voice.topPlaces.length ? voice.topPlaces.slice(0, 3).map((place, index) => <div className="schedule-row" key={place.id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{place.label}</strong>{place.guildName && <small>{place.guildName}</small>}</div><i><b style={{ width: `${place.count / max * 100}%` }} /></i><small>{formatDuration(place.count)}</small></div>) : <p className="quiet-copy">No voice places were recorded.</p>}
      </div>
    </div>
  )
}

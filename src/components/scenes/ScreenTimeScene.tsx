import { formatDuration } from '../../domain/format'
import type { SceneProps } from '../recapScenes'

const number = new Intl.NumberFormat('en-GB')
const known = (value: number | null) => value === null ? 'unknown' : number.format(value)

export function ScreenTimeScene({ stats }: SceneProps) {
  if (!stats.activity) return null
  const { app, community } = stats.activity
  const devices = app.devices ? [
    { key: 'desktop', label: 'Desktop', minutes: app.devices.desktop },
    { key: 'mobile', label: 'Mobile', minutes: app.devices.mobile },
    { key: 'other', label: 'Other', minutes: app.devices.other },
  ].filter((device) => device.minutes > 0) : []
  const counters = [
    { label: 'Servers joined', value: community.serversJoined },
    { label: 'Slash commands', value: community.slashCommands },
    { label: 'Messages edited', value: community.messagesEdited },
    { label: 'Servers you are in now', value: community.serversNow },
  ]

  return (
    <div className="scene screen-time-scene" data-testid="scene-screen-time">
      <div className="scene-heading"><p className="scene-index">Screen time</p><h2>Time with the app open</h2><p>Sessions and opens as Discord logged them; unknown means the export never recorded it.</p></div>
      <div className="screen-opens"><strong>{known(app.opens)}</strong> <span>app opens{app.busiestOpenHour !== null && <small> most often around {String(app.busiestOpenHour).padStart(2, '0')}:00</small>}</span></div>
      <div className="screen-session"><span>Time in app</span><strong>{app.sessionMinutes === null ? 'unknown' : formatDuration(app.sessionMinutes)}</strong></div>
      <div className="screen-devices">
        <h3>Devices</h3>
        {devices.length ? <>
          <div className="device-bar" aria-hidden="true">{devices.map((device) => <i key={device.key} className={`device-${device.key}`} style={{ flexGrow: device.minutes }} />)}</div>
          <div className="device-legend">{devices.map((device) => <div key={device.key}><i className={`device-${device.key}`} /><span>{device.label}</span><strong>{formatDuration(device.minutes)}</strong></div>)}</div>
        </> : <p className="quiet-copy">Device time is unknown for this year.</p>}
      </div>
      <div className="screen-counters">{counters.map((counter) => <div key={counter.label}><span>{counter.label}</span><strong className={counter.value === null ? 'is-unknown' : undefined}>{known(counter.value)}</strong></div>)}</div>
    </div>
  )
}

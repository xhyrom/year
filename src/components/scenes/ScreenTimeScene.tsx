import { formatDuration } from '../../domain/format'
import type { SceneProps } from '../recapScenes'

const number = new Intl.NumberFormat('en-GB')
const known = (value: number | null) => value === null ? 'unknown' : number.format(value)

function Unknown() {
  return <strong className="is-unknown">unknown</strong>
}

export function ScreenTimeScene({ stats }: SceneProps) {
  if (!stats.activity) return null
  const { app, community } = stats.activity
  const busiest = app.busiestOpenHour !== null ? <small> most often around {String(app.busiestOpenHour).padStart(2, '0')}:00</small> : null
  // The headline is always a known number: opens, else time in app. "unknown" stays quiet.
  const lead = app.opens !== null
    ? { value: number.format(app.opens), label: 'app opens', note: busiest }
    : app.sessionMinutes !== null ? { value: formatDuration(app.sessionMinutes), label: 'in the app', note: null } : null
  const side = app.opens !== null
    ? { label: 'Time in app', value: app.sessionMinutes }
    : app.sessionMinutes !== null ? { label: 'App opens', value: null } : null
  const devices = app.devices ? [
    { key: 'desktop', label: 'Desktop', minutes: app.devices.desktop },
    { key: 'mobile', label: 'Mobile', minutes: app.devices.mobile },
    { key: 'other', label: 'Other', minutes: app.devices.other },
  ].filter((device) => device.minutes > 0) : null
  const counters = [
    { label: 'Servers joined', value: community.serversJoined },
    { label: 'Slash commands', value: community.slashCommands },
    { label: 'Messages edited', value: community.messagesEdited },
    { label: 'Servers you are in now', value: community.serversNow },
  ]

  return (
    <div className="scene screen-time-scene" data-testid="scene-screen-time">
      <div className="scene-heading"><p className="scene-index">Screen time</p><h2>Time with the app open</h2><p>Sessions and opens as Discord logged them; unknown means the export never recorded it.</p></div>
      {lead ? <div className="screen-lead"><strong>{lead.value}</strong> <span>{lead.label}{lead.note}</span></div> : <p className="screen-lead-unknown">App opens and time in app: <Unknown /></p>}
      {side && <div className="screen-session"><span>{side.label}</span>{side.value === null ? <Unknown /> : <strong>{formatDuration(side.value)}</strong>}</div>}
      <div className="screen-devices">
        <h3>Devices</h3>
        {devices === null ? <p className="quiet-copy">Device time is unknown for this year.</p> : devices.length ? <>
          <div className="device-bar" aria-hidden="true">{devices.map((device) => <i key={device.key} className={`device-${device.key}`} style={{ flexGrow: device.minutes }} />)}</div>
          <div className="device-legend">{devices.map((device) => <div key={device.key}><i className={`device-${device.key}`} /><span>{device.label}</span><strong>{formatDuration(device.minutes)}</strong></div>)}</div>
        </> : <p className="quiet-copy">No device time was recorded this year.</p>}
      </div>
      <div className="screen-counters">{counters.map((counter) => <div key={counter.label}><span>{counter.label}</span><strong className={counter.value === null ? 'is-unknown' : undefined}>{known(counter.value)}</strong></div>)}</div>
    </div>
  )
}

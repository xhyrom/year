import { formatDuration, formatHour } from '../../../domain/format'
import type { ActivityStats } from '../../../domain/rewind'
import { KpiRow } from '../../retro/KpiRow'
import { RankedTable } from '../../retro/RankedTable'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import { FactList } from './FactList'
import type { SectionProps } from './sectionProps'

const known = (value: number | null) => value === null ? null : number.format(value)

function Devices({ devices }: { devices: ActivityStats['app']['devices'] }) {
  if (!devices) return <p className="report-quiet">Device time is unknown for this year.</p>
  const total = devices.desktop + devices.mobile + devices.other
  if (total <= 0) return <p className="report-quiet">No device time was recorded this year.</p>
  const rows = [
    { label: 'Desktop', minutes: devices.desktop },
    { label: 'Mobile', minutes: devices.mobile },
    { label: 'Other', minutes: devices.other },
  ].filter(({ minutes }) => minutes > 0)
  return <RankedTable caption="Devices" columns={['Device', 'Time']} rows={rows.map(({ label, minutes }) => ({ label, value: formatDuration(minutes), share: minutes / total }))} />
}

export function ScreenTimeSection({ section, stats }: SectionProps) {
  if (!stats.activity) return null
  const { app, community } = stats.activity
  const totals = [
    { label: 'App opens', value: known(app.opens) },
    { label: 'Time in app', value: app.sessionMinutes === null ? null : formatDuration(app.sessionMinutes) },
  ]
  // Only known numbers make the headline; "unknown" stays quiet among the facts.
  const headline = totals.flatMap(({ label, value }) => value === null ? [] : [{ label, value }])
  return (
    <>
      <SectionHead index={section.index} title={section.title} note="from Discord’s activity log" />
      {headline.length > 0 && <KpiRow items={headline} />}
      <div className="report-grid report-grid-even">
        <Devices devices={app.devices} />
        <div className="report-panel">
          <h3>Around the app</h3>
          <FactList facts={[
            ...totals.filter(({ value }) => value === null),
            ...(app.busiestOpenHour === null ? [] : [{ label: 'Most opens around', value: formatHour(app.busiestOpenHour) }]),
            { label: 'Servers joined', value: known(community.serversJoined) },
            { label: 'Slash commands', value: known(community.slashCommands) },
            { label: 'Messages edited', value: known(community.messagesEdited) },
            { label: 'Servers you are in now', value: known(community.serversNow) },
          ]} />
        </div>
      </div>
    </>
  )
}

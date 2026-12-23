import { formatDuration, formatPercent, formatStatsDay } from '../../../domain/format'
import { KpiRow } from '../../retro/KpiRow'
import { RankedTable } from '../../retro/RankedTable'
import { SectionHead } from '../../retro/SectionHead'
import { Stamp } from '../../retro/Stamp'
import { number } from '../charts/chartUtils'
import { hasVoice } from '../sections'
import { shareOfTop } from './rankedShare'
import type { SectionProps } from './sectionProps'

export function OnAirSection({ section, stats }: SectionProps) {
  if (!hasVoice(stats.activity)) return null
  const { minutes, days, nightShare, topPlaces, longest } = stats.activity.voice
  return (
    <>
      <SectionHead index={section.index} title={section.title} note="from Discord’s activity log" />
      <KpiRow items={[
        { label: 'In voice', value: formatDuration(minutes), accent: true },
        { label: 'Days on air', value: number.format(days) },
        { label: 'Between 22:00 and 06:00', value: formatPercent(nightShare) },
      ]} />
      <div className="report-grid">
        <RankedTable caption="Programme" columns={['Place', 'Time']} expandable
          rows={topPlaces.map(({ label, count, guildName }) => ({ label, note: guildName, value: formatDuration(count), share: shareOfTop(count, topPlaces) }))} />
        <div className="report-panel on-air-panel">
          <Stamp>On air</Stamp>
          {longest && (
            <div>
              <h3>Longest call</h3>
              <Stamp tone="ink">{formatDuration(longest.minutes)}</Stamp>
              <p>{formatStatsDay(longest.date)}</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

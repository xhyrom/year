import { formatPercent, formatStatsDay } from '../../../domain/format'
import { SectionHead } from '../../retro/SectionHead'
import { messagesText } from '../charts/chartUtils'
import { HourWave } from '../charts/HourWave'
import { WeekdayGrid } from '../charts/WeekdayGrid'
import { YearHeatmap } from '../charts/YearHeatmap'
import { FactList } from './FactList'
import type { SectionProps } from './sectionProps'

export function RhythmSection({ section, stats }: SectionProps) {
  const { busiestDay, messageCount, nightRatio } = stats
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <div className="report-grid">
        <div className="report-panel">
          <h3>Around the clock</h3>
          <HourWave values={stats.hourly} />
        </div>
        <div className="report-panel">
          <h3>Days of the week</h3>
          <WeekdayGrid values={stats.weekdays} />
        </div>
        <div className="report-panel rhythm-year">
          <h3>Every day of {stats.year}</h3>
          <div className="heatmap-scroll">
            <YearHeatmap year={stats.year} daily={stats.daily} />
          </div>
          <FactList facts={[
            ...(busiestDay ? [{ label: 'Busiest day', value: formatStatsDay(busiestDay.date), note: messagesText(busiestDay.count) }] : []),
            ...(messageCount > 0 ? [{ label: 'Sent between 22:00 and 06:00', value: formatPercent(nightRatio) }] : []),
          ]} />
        </div>
      </div>
    </>
  )
}

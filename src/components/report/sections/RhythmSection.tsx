import { SectionHead } from '../../retro/SectionHead'
import { HourWave } from '../charts/HourWave'
import { WeekdayGrid } from '../charts/WeekdayGrid'
import { YearHeatmap } from '../charts/YearHeatmap'
import type { SectionProps } from './sectionProps'

export function RhythmSection({ section, stats }: SectionProps) {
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
        </div>
      </div>
    </>
  )
}

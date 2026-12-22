import { formatCount, formatStatsMonth } from '../../../domain/format'
import { SectionHead } from '../../retro/SectionHead'
import { messagesText, number } from '../charts/chartUtils'
import { MonthlyBars } from '../charts/MonthlyBars'
import { FactList } from './FactList'
import type { SectionProps } from './sectionProps'

const decimal = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })

export function VolumeSection({ section, stats }: SectionProps) {
  const { busiestMonth, messageCount, activeDays } = stats
  return (
    <>
      <SectionHead index={section.index} title={section.title} note="from your own messages" />
      <div className="report-grid">
        <div className="report-panel">
          <h3>Messages by month</h3>
          <MonthlyBars values={stats.monthly} />
        </div>
        <div className="report-panel">
          <h3>What went out</h3>
          <FactList facts={[
            { label: 'Words', value: number.format(stats.wordCount) },
            { label: 'Characters', value: number.format(stats.characterCount) },
            { label: 'Attachments', value: number.format(stats.attachmentCount) },
            { label: 'Average words per message', value: decimal.format(stats.averageWords) },
            ...(activeDays > 0 ? [{ label: 'Messages per active day', value: decimal.format(messageCount / activeDays) }] : []),
            { label: 'Longest streak', value: formatCount(stats.longestStreak, 'day') },
            ...(busiestMonth ? [{ label: 'Busiest month', value: formatStatsMonth(stats.year, busiestMonth.month), note: messagesText(busiestMonth.count) }] : []),
          ]} />
        </div>
      </div>
    </>
  )
}

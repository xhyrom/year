import { formatCount, formatPercent } from '../../../domain/format'
import { RankedTable } from '../../retro/RankedTable'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import { LengthBars } from '../charts/LengthBars'
import { FactList } from './FactList'
import { shareOfTop } from './rankedShare'
import type { SectionProps } from './sectionProps'

export function HabitsSection({ section, stats }: SectionProps) {
  const { habits, messageCount } = stats
  const { topDomains, mostMentioned } = habits
  const habitRows = [
    { label: 'Questions', note: 'messages with a question mark', count: habits.questionMessages },
    { label: 'Laughter', note: 'haha, lol, xd and friends', count: habits.laughMessages },
    { label: 'Caps lock', note: 'messages written in capitals', count: habits.capsMessages },
    { label: 'Links', note: 'messages with a link', count: habits.linkMessages },
    { label: 'GIFs', note: 'Tenor, Giphy or .gif links', count: habits.gifMessages },
  ].map(({ label, note, count }) => {
    const share = messageCount ? count / messageCount : 0
    return { label, note, value: `${number.format(count)} · ${formatPercent(share)}`, share }
  })
  return (
    <>
      <SectionHead index={section.index} title={section.title} note="counted from your own messages" />
      <div className="report-grid report-grid-even">
        <RankedTable caption="How you write" columns={['Habit', 'Messages']} rows={habitRows} />
        <div className="report-panel">
          <h3>Message length in words</h3>
          <LengthBars values={habits.lengthBuckets} />
        </div>
        {topDomains.length > 0
          ? <RankedTable caption="Most linked" columns={['Site', 'Links']} expandable
              rows={topDomains.map(({ domain, count }) => ({ label: domain, value: number.format(count), share: shareOfTop(count, topDomains) }))} />
          : <p className="report-quiet">No links this year.</p>}
        <div className="report-panel">
          <h3>Mentions and extremes</h3>
          <FactList facts={[
            ...(mostMentioned ? [{ label: 'Most mentioned', value: mostMentioned.label, note: formatCount(mostMentioned.count, 'mention') }] : []),
            { label: 'Mentions of people', value: number.format(habits.mentionCount) },
            { label: '@everyone or @here', value: number.format(habits.everyoneMentions) },
            { label: 'Longest message', value: formatCount(habits.longestMessageWords, 'word') },
          ]} />
        </div>
      </div>
    </>
  )
}

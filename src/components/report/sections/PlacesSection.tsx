import { formatCount } from '../../../domain/format'
import { RankedTable } from '../../retro/RankedTable'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import { KindSplit } from './KindSplit'
import { shareOfTop } from './rankedShare'
import type { SectionProps } from './sectionProps'

export function PlacesSection({ section, stats }: SectionProps) {
  const { topServers, topConversations, people } = stats
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={`${formatCount(stats.uniqueConversations, 'conversation')} across ${formatCount(stats.uniqueServers, 'server')}`} />
      <div className="report-grid report-grid-even">
        {topServers.length > 0
          ? <RankedTable caption="Top servers" columns={['Server', 'Messages']} expandable
              rows={topServers.map(({ label, count }) => ({ label, value: number.format(count), share: shareOfTop(count, topServers) }))} />
          : <p className="report-quiet">No server activity this year.</p>}
        <RankedTable caption="Top conversations" columns={['Conversation', 'Messages']} expandable
          rows={topConversations.map(({ label, count, guildName }) => ({ label, note: guildName, value: number.format(count), share: shareOfTop(count, topConversations) }))} />
        <KindSplit label="Where your messages went" split={people.split} />
        <KindSplit label="Where your voice time went" split={people.voiceSplit} />
      </div>
    </>
  )
}

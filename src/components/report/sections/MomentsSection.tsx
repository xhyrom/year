import { useId } from 'react'
import { formatCount, formatHour, formatStatsDay } from '../../../domain/format'
import type { MomentPlace, MomentStats } from '../../../domain/rewind'
import { SectionHead } from '../../retro/SectionHead'
import { messagesText } from '../charts/chartUtils'
import { FactList } from './FactList'
import type { Fact } from './FactList'
import type { SectionProps } from './sectionProps'

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' })
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

function messageFact(label: string, place: MomentPlace | null): Fact[] {
  if (!place) return []
  const date = new Date(place.timestamp)
  return [{ label, value: `${dayFormat.format(date)} at ${timeFormat.format(date)}`, note: place.placeLabel }]
}

function Silence({ silence }: { silence: MomentStats['longestSilence'] }) {
  const titleId = useId()
  return (
    <div className="report-panel">
      <h3 id={titleId}>Longest silence</h3>
      {silence ? (
        <ol className="silence-line" aria-labelledby={titleId}>
          <li><span>Last active</span><strong>{formatStatsDay(silence.lastActive)}</strong></li>
          <li className="silence-gap"><span>Silence</span><strong>{formatCount(silence.days, 'day')}</strong></li>
          <li><span>Comeback</span><strong>{formatStatsDay(silence.comeback)}</strong></li>
        </ol>
      ) : <p>No silence: you sent something every day between your first and last message.</p>}
    </div>
  )
}

export function MomentsSection({ section, stats }: SectionProps) {
  const { firstMessage, lastMessage, peakHour, longestSilence, newConversations, newServers } = stats.moments
  return (
    <>
      <SectionHead index={section.index} title={section.title} note="the edges of your year and its loudest hour" />
      <div className="report-grid report-grid-even">
        <div className="report-panel">
          <h3>On the record</h3>
          <FactList facts={[
            ...messageFact('First message', firstMessage),
            ...(peakHour ? [{ label: 'Peak hour', value: formatHour(peakHour.hour), note: `${formatStatsDay(peakHour.date)} · ${messagesText(peakHour.count)} in one hour`, marked: true }] : []),
            ...messageFact('Last message', lastMessage),
            { label: 'New this year', value: `${formatCount(newConversations, 'conversation')} · ${formatCount(newServers, 'server')}` },
          ]} />
        </div>
        <Silence silence={longestSilence} />
      </div>
    </>
  )
}

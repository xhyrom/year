import { formatDuration, formatHour, formatPercent } from '../../../domain/format'
import type { CrewStats, PersonScore } from '../../../domain/rewind'
import { RankedTable } from '../../retro/RankedTable'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import { FactList } from './FactList'
import { KindSplit } from './KindSplit'
import type { SectionProps } from './sectionProps'

/** The raw parts behind a sidekick, never the weighted points. */
function sidekickFacts(person: PersonScore) {
  const callMinutes = (person.dmVoiceMinutes ?? 0) + (person.groupVoiceMinutes ?? 0)
  return [
    { label: 'DM messages', count: person.dmMessages, value: number.format(person.dmMessages) },
    { label: 'Calls', count: callMinutes, value: formatDuration(callMinutes) },
    { label: 'Mentions', count: person.mentions, value: number.format(person.mentions) },
    { label: 'Group messages together', count: person.groupMessages, value: number.format(person.groupMessages) },
  ].filter(({ count }) => count > 0)
}

function crewNote(crew: CrewStats): string {
  return [
    crew.members.join(', '),
    crew.messages > 0 && `${formatPercent(crew.share)} of your messages`,
    crew.voiceMinutes && `${formatDuration(crew.voiceMinutes)} on calls`,
    crew.topMention && `you mention ${crew.topMention} most`,
    crew.busiestHour !== null && `busiest at ${formatHour(crew.busiestHour)}`,
  ].filter(Boolean).join(' · ')
}

export function PeopleSection({ section, stats }: SectionProps) {
  const { sidekick, crews, split, voiceSplit } = stats.people
  return (
    <>
      <SectionHead index={section.index} title={section.title} note="only what you sent, mentioned and called" />
      <div className="report-grid report-grid-even">
        <div className="report-panel sidekick-panel">
          <p>Your sidekick</p>
          <h3>{sidekick ? sidekick.label : 'No one stood out'}</h3>
          {sidekick ? <FactList facts={sidekickFacts(sidekick)} /> : <p>Your conversations were spread evenly this year.</p>}
        </div>
        {crews.length > 0
          ? <RankedTable caption="Your crews" columns={['Group chat', 'Your messages']}
              rows={crews.map((crew) => ({ label: crew.label, note: crewNote(crew), value: number.format(crew.messages) }))} />
          : <p className="report-quiet">No group chats this year.</p>}
        <KindSplit label="Messages" split={split} />
        <KindSplit label="Voice time" split={voiceSplit} />
      </div>
    </>
  )
}

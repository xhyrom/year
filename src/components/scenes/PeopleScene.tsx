import { formatDuration, messageWord } from '../../domain/format'
import type { ConversationSplit, PersonScore } from '../../domain/rewind'
import type { SceneProps } from '../recapScenes'

const number = new Intl.NumberFormat('en-GB')
const percent = (share: number) => `${Math.round(share * 100)}%`
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

/** The raw parts behind a sidekick, never the weighted points. */
export function sidekickParts(person: PersonScore): string[] {
  const callMinutes = (person.dmVoiceMinutes ?? 0) + (person.groupVoiceMinutes ?? 0)
  return [
    person.dmMessages > 0 ? `${number.format(person.dmMessages)} DM ${messageWord(person.dmMessages)}` : null,
    callMinutes > 0 ? `${formatDuration(callMinutes)} of calls` : null,
    person.mentions > 0 ? `${number.format(person.mentions)} ${person.mentions === 1 ? 'mention' : 'mentions'}` : null,
    person.groupMessages > 0 ? `${number.format(person.groupMessages)} group ${messageWord(person.groupMessages)} together` : null,
  ].filter((part): part is string => part !== null)
}

function SplitStrip({ split, label, testId }: { split: ConversationSplit; label?: string; testId?: string }) {
  const segments = [
    { key: 'servers', label: 'servers', share: split.servers },
    { key: 'dms', label: 'direct messages', share: split.dms },
    { key: 'groups', label: 'group chats', share: split.groups },
  ]
  return <div className="split-strip" data-testid={testId}>
    {label && <strong className="split-label">{label}</strong>}
    <div className="split-bar" aria-hidden="true">{segments.map((segment) => <i key={segment.key} className={`split-${segment.key}`} style={{ flexGrow: segment.share }} />)}</div>
    <p>{segments.map((segment) => <span key={segment.key}><i className={`split-${segment.key}`} />{percent(segment.share)} {segment.label}</span>)}</p>
  </div>
}

export function PeopleScene({ stats }: SceneProps) {
  const { sidekick, crews, split, voiceSplit } = stats.people
  const [crew] = crews
  const crewFacts = crew ? [
    crew.messages > 0 ? `${number.format(crew.messages)} ${messageWord(crew.messages)} from you, ${percent(crew.share)} of your year` : null,
    crew.voiceMinutes ? `${formatDuration(crew.voiceMinutes)} on group calls` : null,
    crew.topMention ? `you mention ${crew.topMention} most` : null,
    crew.busiestHour !== null ? `busiest at ${hourLabel(crew.busiestHour)}` : null,
  ].filter((fact): fact is string => fact !== null) : []
  return (
    <div className="scene people-scene" data-testid="scene-people">
      <div className="scene-heading"><p className="scene-index">Your people</p><h2>Who you kept close</h2><p>Only what you sent counts here: your messages, your mentions and your calls.</p></div>
      <div className="sidekick-field">
        {sidekick ? <><span>Your sidekick</span><h3>{sidekick.label}</h3><p>{sidekickParts(sidekick).join(' · ')}</p></> : <><span>Your sidekick</span><h3>No one stood out</h3><p>Your conversations were spread evenly this year.</p></>}
      </div>
      <div className="crew-column">
        <h3>Your crew</h3>
        {crew ? <>
          <div className="crew-lead"><strong>{crew.label}</strong><small>{crew.members.join(', ')}</small><p>{crewFacts.join(' · ')}</p></div>
          {crews.slice(1, 3).map((item, index) => <div className="rank-row" key={item.id}><span>{String(index + 2).padStart(2, '0')}</span><strong>{item.label}</strong><small>{number.format(item.messages)}</small></div>)}
        </> : <p className="quiet-copy">No group chats this year.</p>}
      </div>
      {split.servers + split.dms + split.groups > 0 && <SplitStrip split={split} />}
      {voiceSplit !== null && <SplitStrip split={voiceSplit} label="Voice time" testId="voice-split" />}
    </div>
  )
}

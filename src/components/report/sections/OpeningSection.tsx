import { useState } from 'react'
import { formatDuration } from '../../../domain/format'
import type { PeriodStats } from '../../../domain/rewind'
import { KpiRow } from '../../retro/KpiRow'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import type { SectionProps } from './sectionProps'

function WarningNote({ warnings }: { warnings: string[] }) {
  const [open, setOpen] = useState(false)
  if (!warnings.length) return null
  return (
    <div className="report-warnings">
      <button type="button" aria-expanded={open} aria-controls="package-warnings" onClick={() => setOpen((value) => !value)}>
        Some parts of this package could not be read <small>{open ? 'hide' : `show ${warnings.length}`}</small>
      </button>
      <ul id="package-warnings" hidden={!open}>{warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}</ul>
    </div>
  )
}

/** The headline numbers. A year without sent messages is told by what the activity data holds instead. */
function headlines({ messageCount, activeDays, activity }: PeriodStats) {
  const sent = messageCount > 0
  // A zero is worth a place next to the messages, but not as the headline of a year without them.
  const shown = (value: number | null | undefined): value is number => typeof value === 'number' && (sent || value > 0)
  const items: { label: string; value: string }[] = []
  if (sent) items.push({ label: 'Messages', value: number.format(messageCount) }, { label: 'Active days', value: number.format(activeDays) })
  const minutes = activity?.voice?.minutes
  if (shown(minutes)) items.push({ label: 'In voice', value: formatDuration(minutes) })
  const opens = activity?.app.opens
  if (!sent && shown(opens)) items.push({ label: 'App opens', value: number.format(opens) })
  const reactions = activity?.reactions?.count
  if (shown(reactions)) items.push({ label: 'Reactions added', value: number.format(reactions) })
  return items.map((item, index) => ({ ...item, accent: index === 0 }))
}

export function OpeningSection({ section, stats, archetype, warnings = [] }: SectionProps) {
  const kpis = headlines(stats)
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={`your ${stats.year}`} />
      <p className="opening-lead">{stats.messageCount === 0 ? `This export has no sent messages for ${stats.year}.` : 'Messages, places and little patterns that made your year entirely yours.'}</p>
      {kpis.length > 0 ? <KpiRow items={kpis} /> : <p className="report-quiet">No voice time, app opens or reactions to show for this year.</p>}
      {archetype && <p className="opening-archetype">This year’s archetype: <strong>{archetype.title}</strong> <span>{archetype.subtitle}</span></p>}
      <WarningNote warnings={warnings} />
    </>
  )
}

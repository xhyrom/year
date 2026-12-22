import { useState } from 'react'
import { formatDuration } from '../../../domain/format'
import { KpiRow } from '../../retro/KpiRow'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import { hasScreenTime, hasVoice } from '../sections'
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

export function OpeningSection({ section, stats, archetype, warnings = [] }: SectionProps) {
  const { activity, messageCount, activeDays } = stats
  const kpis = [{ label: 'Messages', value: number.format(messageCount), accent: true }, { label: 'Active days', value: number.format(activeDays), accent: false }]
  if (activity?.voice) kpis.push({ label: 'In voice', value: formatDuration(activity.voice.minutes), accent: false })
  if (activity?.reactions) kpis.push({ label: 'Reactions added', value: number.format(activity.reactions.count), accent: false })
  const quiet = messageCount === 0 && !hasVoice(activity) && !hasScreenTime(activity) && !activity?.reactions?.count
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={`your ${stats.year}`} />
      <p className="opening-lead">{quiet ? 'A quiet year on the air.' : 'Messages, places and little patterns that made your year entirely yours.'}</p>
      <KpiRow items={kpis} />
      {archetype && <p className="opening-archetype">This year’s archetype: <strong>{archetype.title}</strong> <span>{archetype.subtitle}</span></p>}
      <WarningNote warnings={warnings} />
    </>
  )
}

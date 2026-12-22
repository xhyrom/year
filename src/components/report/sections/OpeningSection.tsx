import { useState } from 'react'
import { messageWord } from '../../../domain/format'
import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

const number = new Intl.NumberFormat('en-GB')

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

export function OpeningSection({ section, stats, warnings = [] }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">
        {stats.messageCount > 0 ? `${number.format(stats.messageCount)} ${messageWord(stats.messageCount)} sent in ${stats.year}.` : `No messages sent in ${stats.year}.`}
      </p>
      <WarningNote warnings={warnings} />
    </>
  )
}

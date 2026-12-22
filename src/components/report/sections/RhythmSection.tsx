import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function RhythmSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your hours, weekdays and year calendar will appear here.</p>
    </>
  )
}

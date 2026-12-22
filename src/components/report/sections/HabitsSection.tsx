import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function HabitsSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your writing habits will appear here.</p>
    </>
  )
}

import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function MomentsSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your first message, last message and longest silence will appear here.</p>
    </>
  )
}

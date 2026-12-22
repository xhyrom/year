import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function PeopleSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your sidekick and crews will appear here.</p>
    </>
  )
}

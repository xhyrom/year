import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function PlacesSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your top servers and conversations will appear here.</p>
    </>
  )
}

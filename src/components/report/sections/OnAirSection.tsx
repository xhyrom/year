import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function OnAirSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your voice hours and calls will appear here.</p>
    </>
  )
}

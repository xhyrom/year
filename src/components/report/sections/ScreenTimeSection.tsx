import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function ScreenTimeSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">App opens, time in app and devices will appear here.</p>
    </>
  )
}

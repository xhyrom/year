import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function VolumeSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Messages by month will appear here.</p>
    </>
  )
}

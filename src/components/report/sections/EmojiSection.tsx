import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function EmojiSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your top emoji and reactions will appear here.</p>
    </>
  )
}

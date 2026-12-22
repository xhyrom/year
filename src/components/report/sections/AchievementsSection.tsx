import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function AchievementsSection({ section }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="report-placeholder">Your achievement stamps will appear here.</p>
    </>
  )
}

import { Keycap } from '../../retro/Keycap'
import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function ArchetypeSection({ section, stats, archetype, activityStream = null, onOpenPrivate, onOpenStudio }: SectionProps) {
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      {archetype && <p className="report-placeholder">{archetype.title}. {archetype.subtitle}</p>}
      <div className="report-actions">
        <Keycap primary onClick={onOpenStudio}>Open Card Studio</Keycap>
        <Keycap onClick={onOpenPrivate}>What Discord knows</Keycap>
        {(activityStream === null || stats.activity === null) && <p>A new export with activity data unlocks voice, reactions and screen time.</p>}
      </div>
    </>
  )
}

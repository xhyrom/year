import { Mascot } from '../../mascot/Mascot'
import { MascotEditor } from '../../mascot/MascotEditor'
import { Keycap } from '../../retro/Keycap'
import { RedLoop } from '../../retro/RedLoop'
import { SectionHead } from '../../retro/SectionHead'
import type { SectionProps } from './sectionProps'

export function ArchetypeSection({ section, stats, archetype, mascot, onMascotChange, activityStream = null, onOpenPrivate, onOpenStudio }: SectionProps) {
  if (!archetype || !mascot || !onMascotChange) return null
  const [keyStat, ...explainers] = archetype.explainers
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <div className="report-grid report-grid-even">
        <div className="report-panel archetype-text">
          <h3>{archetype.title}</h3>
          <p className="archetype-subtitle">{archetype.subtitle}</p>
          <p>{archetype.description}</p>
          <ul>
            <li><RedLoop>{keyStat}</RedLoop></li>
            {explainers.map((explainer) => <li key={explainer}>{explainer}</li>)}
          </ul>
          <p className="archetype-level tabular-nums">Level {archetype.level} · Signal rarity {archetype.rarity} / 99</p>
          <p className="archetype-level">A playful interpretation of your statistics, not a personality test.</p>
          <div className="report-actions">
            <Keycap primary onClick={onOpenStudio}>Open Card Studio</Keycap>
            <Keycap onClick={onOpenPrivate}>What Discord knows</Keycap>
          </div>
          {(activityStream === null || stats.activity === null) && <p className="archetype-level">A new export with activity data unlocks voice, reactions and screen time.</p>}
        </div>
        <div className="report-panel archetype-mascot-panel">
          <div className="archetype-portrait"><Mascot config={mascot} /></div>
          <MascotEditor config={mascot} onChange={onMascotChange} />
        </div>
      </div>
    </>
  )
}

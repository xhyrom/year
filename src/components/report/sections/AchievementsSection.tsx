import { Stamp } from '../../retro/Stamp'
import { SectionHead } from '../../retro/SectionHead'
import { number } from '../charts/chartUtils'
import type { SectionProps } from './sectionProps'

export function AchievementsSection({ section, archetype }: SectionProps) {
  if (!archetype) return null
  const { achievements } = archetype
  const unlocked = achievements.filter((item) => item.unlocked)
  return (
    <>
      <SectionHead index={section.index} title={section.title} note={section.note} />
      <p className="award-count tabular-nums">{unlocked.length} of {achievements.length} unlocked</p>
      <ul className="award-grid">
        {achievements.map((item) => (
          <li key={item.id} className={item.unlocked ? 'award award-unlocked' : 'award award-locked'}>
            {/* unlocked stamps take turns between red and ink */}
            <Stamp tone={item.unlocked && unlocked.indexOf(item) % 2 === 0 ? 'red' : 'ink'}><strong>{item.title}</strong></Stamp>
            <span className="visually-hidden">{item.unlocked ? 'Unlocked' : 'Locked'}</span>
            <p>{item.description}</p>
            {!item.unlocked && <small className="tabular-nums">{number.format(item.progress)}/{number.format(item.target)}</small>}
          </li>
        ))}
      </ul>
    </>
  )
}

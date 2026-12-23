import { useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import type { MascotConfig } from '../../domain/mascot'
import type { ArchetypeResult, PeriodStats } from '../../domain/rewind'
import { reportSections } from './sections'
import type { ReportSection, SectionId } from './sections'
import { AchievementsSection } from './sections/AchievementsSection'
import { ArchetypeSection } from './sections/ArchetypeSection'
import { EmojiSection } from './sections/EmojiSection'
import { HabitsSection } from './sections/HabitsSection'
import { MomentsSection } from './sections/MomentsSection'
import { OnAirSection } from './sections/OnAirSection'
import { OpeningSection } from './sections/OpeningSection'
import { PeopleSection } from './sections/PeopleSection'
import { PlacesSection } from './sections/PlacesSection'
import { RhythmSection } from './sections/RhythmSection'
import { ScreenTimeSection } from './sections/ScreenTimeSection'
import type { SectionProps } from './sections/sectionProps'
import { VolumeSection } from './sections/VolumeSection'

interface Props {
  stats: PeriodStats
  archetype: ArchetypeResult
  mascot: MascotConfig
  onMascotChange: (config: MascotConfig) => void
  onOpenStudio: () => void
  onOpenPrivate: () => void
  warnings: string[]
  activityStream: 'analytics' | 'reporting' | null
}

const sectionComponents: Record<SectionId, ComponentType<SectionProps>> = {
  opening: OpeningSection,
  volume: VolumeSection,
  places: PlacesSection,
  people: PeopleSection,
  rhythm: RhythmSection,
  'on-air': OnAirSection,
  habits: HabitsSection,
  moments: MomentsSection,
  emoji: EmojiSection,
  'screen-time': ScreenTimeSection,
  achievements: AchievementsSection,
  archetype: ArchetypeSection,
}

/** The strip read as "current": from just below the sticky bars (report.css: 60px + 44px + 1rem gap, with slack) to mid-screen. */
const readingStrip = '-140px 0px -50% 0px'

const elementId = (id: SectionId) => `report-${id}`

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const change = () => setReduced(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  return reduced
}

/** The topmost section inside the reading strip; the first one until the observer says otherwise. */
function useActiveSection(sections: ReportSection[]): SectionId {
  const [active, setActive] = useState(sections[0].id)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const visible = new Set<string>()
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target.id)
        else visible.delete(target.id)
      }
      const topmost = sections.find(({ id }) => visible.has(elementId(id)))
      if (topmost) setActive(topmost.id)
    }, { rootMargin: readingStrip })
    for (const { id } of sections) {
      const element = document.getElementById(elementId(id))
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [sections])
  return active
}

function ReportTabs({ sections, active, reduced }: { sections: ReportSection[]; active: SectionId; reduced: boolean }) {
  const bar = useRef<HTMLElement>(null)

  // Scrolls only the bar itself; scrollIntoView here would also cut off a running page scroll.
  useEffect(() => {
    const tab = bar.current?.querySelector<HTMLElement>('[aria-current]')
    if (bar.current && tab) bar.current.scrollLeft = tab.offsetLeft - (bar.current.clientWidth - tab.offsetWidth) / 2
  }, [active])

  const goTo = (id: SectionId) => {
    const section = document.getElementById(elementId(id))
    section?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
    // Like an in-page link, so the next Tab press continues inside the chosen section.
    section?.focus({ preventScroll: true })
  }

  return (
    <nav className="report-tabs" aria-label="Report sections" ref={bar}>
      {sections.map(({ id, title }) => (
        <button key={id} type="button" aria-current={id === active ? 'location' : undefined} onClick={() => goTo(id)}>{title}</button>
      ))}
    </nav>
  )
}

export function ReportPage(props: Props) {
  const { stats } = props
  const reduced = useReducedMotion()
  const sections = useMemo(() => reportSections(stats), [stats])
  const active = useActiveSection(sections)

  return (
    <section className="report" aria-label="Discord Rewind" data-motion={reduced ? 'reduced' : 'full'}>
      <h1 className="visually-hidden">Your {stats.year} is on the air.</h1>
      <ReportTabs sections={sections} active={active} reduced={reduced} />
      <div className="report-body">
        {sections.map((section) => {
          const Section = sectionComponents[section.id]
          return (
            <section key={section.id} id={elementId(section.id)} className="report-section" aria-label={section.title} tabIndex={-1}>
              <Section {...props} section={section} />
            </section>
          )
        })}
      </div>
    </section>
  )
}

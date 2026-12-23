import type { MascotConfig } from '../../../domain/mascot'
import type { ArchetypeResult, PeriodStats } from '../../../domain/rewind'
import type { ReportSection } from '../sections'

/** What every report section receives; each one reads only the parts it needs. */
export interface SectionProps {
  section: ReportSection
  stats: PeriodStats
  archetype?: ArchetypeResult
  mascot?: MascotConfig
  onMascotChange?: (config: MascotConfig) => void
  warnings?: string[]
  activityStream?: 'analytics' | 'reporting' | null
  onOpenPrivate?: () => void
  onOpenStudio?: () => void
}

import { useRef, useState } from 'react'
import { createDemoAnalysis } from '../domain/demo'
import { deriveArchetype } from '../domain/archetypes'
import { defaultMascotFor } from '../domain/mascot'
import type { MascotConfig } from '../domain/mascot'
import type { AnalysisResult } from '../domain/rewind'
import { analyzeDiscordZip } from '../import/importClient'
import type { ImportProgress } from '../import/packageTypes'

export type AppPhase = 'landing' | 'importing' | 'recap' | 'studio' | 'private'

const importMessages: Record<string, string> = {
  INVALID_ZIP: 'The ZIP could not be read. Download your Discord Data Package again and choose an undamaged file.',
  INVALID_PACKAGE: 'This package has an unreadable structure. Use the original export from Discord settings, not a modified ZIP.',
  EMPTY_PACKAGE: 'No sent messages or activity were found in this package. Request a new export with messages included.',
  UNKNOWN: 'The import failed. Try again or explore the demo first.',
}

export function importErrorMessage(code?: string): string {
  return importMessages[code ?? 'UNKNOWN'] ?? importMessages.UNKNOWN
}

export function useRewind() {
  const [phase, setPhase] = useState<AppPhase>('landing')
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const [mascot, setMascot] = useState<MascotConfig>(() => defaultMascotFor('balanced-echo', 'rewind'))
  const [progress, setProgress] = useState<ImportProgress>({ stage: 'metadata', current: 0, total: 0 })
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const acceptAnalysis = (result: AnalysisResult) => {
    const year = result.yearOptions[0] ?? null
    setAnalysis(result)
    setSelectedYear(year)
    if (year !== null) setMascot(defaultMascotFor(deriveArchetype(result.years[year]).id, `${result.profile.id}-${year}`))
    setError(null)
    setPhase('recap')
  }

  const startDemo = () => acceptAnalysis(createDemoAnalysis())

  const importFile = async (file: File) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setError(null)
    setProgress({ stage: 'metadata', current: 0, total: 0 })
    setPhase('importing')
    try {
      const result = await analyzeDiscordZip(file, controller.signal, setProgress)
      if (!controller.signal.aborted) acceptAnalysis(result)
    } catch (caught) {
      if (controller.signal.aborted || (caught instanceof DOMException && caught.name === 'AbortError')) return
      setError(importErrorMessage(caught instanceof Error ? caught.message : undefined))
      setPhase('landing')
    }
  }

  const cancelImport = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setPhase('landing')
  }

  const goHome = () => {
    cancelImport()
    setAnalysis(null)
    setSelectedYear(null)
    setError(null)
    setPhase('landing')
  }

  const selectYear = (year: number) => {
    setSelectedYear(year)
    if (analysis?.years[year]) setMascot(defaultMascotFor(deriveArchetype(analysis.years[year]).id, `${analysis.profile.id}-${year}`))
  }
  const openPrivate = () => setPhase('private')
  const stats = analysis && selectedYear !== null ? analysis.years[selectedYear] ?? null : null
  const archetype = stats ? deriveArchetype(stats) : null
  return { phase, setPhase, analysis, selectedYear, selectYear, stats, archetype, mascot, setMascot, progress, error, startDemo, importFile, cancelImport, goHome, openPrivate }
}

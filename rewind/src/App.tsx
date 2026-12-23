import { useLayoutEffect } from 'react'
import { Landing } from './components/Landing'
import { PeriodPicker } from './components/PeriodPicker'
import { PrivateInsightsView } from './components/PrivateInsightsView'
import { ProgressView } from './components/ProgressView'
import { ReportPage } from './components/report/ReportPage'
import { Keycap } from './components/retro/Keycap'
import { CardStudio } from './components/studio/CardStudio'
import { useRewind } from './state/useRewind'

export function App() {
  const rewind = useRewind()
  // The report is long; the next screen or year must not open at the scroll position left behind.
  useLayoutEffect(() => {
    const toTop = () => { document.documentElement.scrollTop = 0 }
    toTop()
    // A smooth tab jump that is still running can move the page once more before it stops.
    const frame = requestAnimationFrame(toTop)
    return () => cancelAnimationFrame(frame)
  }, [rewind.phase, rewind.selectedYear])

  if (rewind.phase === 'importing') return <ProgressView progress={rewind.progress} onCancel={rewind.cancelImport} />
  if (!rewind.analysis || !rewind.stats || !rewind.archetype || rewind.selectedYear === null || rewind.phase === 'landing') {
    return <Landing onFile={rewind.importFile} onDemo={rewind.startDemo} error={rewind.error} />
  }

  if (rewind.phase === 'studio') {
    return <CardStudio stats={rewind.stats} archetype={rewind.archetype} mascot={rewind.mascot} onBack={() => rewind.setPhase('recap')} onOpenPrivate={rewind.openPrivate} />
  }

  const masthead = <header className="masthead"><span className="wordmark"><span>re</span><i>/</i>wind</span><PeriodPicker years={rewind.analysis.yearOptions} selected={rewind.selectedYear} onChange={rewind.selectYear} /><Keycap onClick={rewind.goHome}>New import</Keycap></header>

  if (rewind.phase === 'private') {
    return (
      <main className="rewind-app">
        {masthead}
        <PrivateInsightsView insights={rewind.analysis.privateInsights} year={rewind.selectedYear} source={rewind.analysis.source} onBack={() => rewind.setPhase('recap')} onOpenStudio={() => rewind.setPhase('studio')} />
      </main>
    )
  }

  return (
    <main className="rewind-app">
      {masthead}
      <ReportPage key={rewind.selectedYear} stats={rewind.stats} archetype={rewind.archetype} mascot={rewind.mascot} onMascotChange={rewind.setMascot} onOpenStudio={() => rewind.setPhase('studio')} onOpenPrivate={rewind.openPrivate} warnings={rewind.analysis.warnings} activityStream={rewind.analysis.activityStream} />
    </main>
  )
}

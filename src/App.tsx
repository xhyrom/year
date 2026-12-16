import { Landing } from './components/Landing'
import { PeriodPicker } from './components/PeriodPicker'
import { PrivateInsightsView } from './components/PrivateInsightsView'
import { ProgressView } from './components/ProgressView'
import { Recap } from './components/Recap'
import { CardStudio } from './components/studio/CardStudio'
import { useRewind } from './state/useRewind'

export function App() {
  const rewind = useRewind()
  if (rewind.phase === 'importing') return <ProgressView progress={rewind.progress} onCancel={rewind.cancelImport} />
  if (!rewind.analysis || !rewind.stats || !rewind.archetype || rewind.selectedYear === null || rewind.phase === 'landing') {
    return <Landing onFile={rewind.importFile} onDemo={rewind.startDemo} error={rewind.error} />
  }

  if (rewind.phase === 'studio') {
    return <CardStudio stats={rewind.stats} archetype={rewind.archetype} mascot={rewind.mascot} onBack={() => rewind.setPhase('recap')} onOpenPrivate={rewind.openPrivate} />
  }

  const appBar = <header className="app-bar"><span className="wordmark"><span>re</span><i>/</i>wind</span><PeriodPicker years={rewind.analysis.yearOptions} selected={rewind.selectedYear} onChange={rewind.selectYear} /><button className="button button-quiet" type="button" onClick={rewind.goHome}>New import</button></header>

  if (rewind.phase === 'private') {
    return (
      <main className="rewind-app">
        {appBar}
        <PrivateInsightsView insights={rewind.analysis.privateInsights} year={rewind.selectedYear} source={rewind.analysis.source} onBack={() => rewind.setPhase('recap')} onOpenStudio={() => rewind.setPhase('studio')} />
      </main>
    )
  }

  return (
    <main className="rewind-app">
      {appBar}
      <Recap key={rewind.selectedYear} stats={rewind.stats} archetype={rewind.archetype} mascot={rewind.mascot} onMascotChange={rewind.setMascot} onOpenStudio={() => rewind.setPhase('studio')} onOpenPrivate={rewind.openPrivate} warnings={rewind.analysis.warnings} activityStream={rewind.analysis.activityStream} />
    </main>
  )
}

import type { ImportProgress } from '../import/packageTypes'
import { Keycap } from './retro/Keycap'

interface Props { progress: ImportProgress; onCancel: () => void }

const stages: { id: ImportProgress['stage']; name: string; label: string }[] = [
  { id: 'metadata', name: 'Profile', label: 'Reading your profile and mapping channels' },
  { id: 'messages', name: 'Messages', label: 'Reading your signals' },
  { id: 'activity', name: 'Activity', label: 'Reading activity' },
  { id: 'summary', name: 'Report', label: 'Tuning the final frequency' },
]

export function ProgressView({ progress, onCancel }: Props) {
  const steps = stages.filter(({ id }) => id !== 'activity' || progress.hasActivity || progress.stage === 'activity')
  const current = steps.findIndex(({ id }) => id === progress.stage)
  const { label } = steps[current]
  const value = progress.total ? Math.round(progress.current / progress.total * 100) : 5
  return (
    <main className="progress-view">
      <header className="masthead"><span className="wordmark"><span>re</span><i>/</i>wind</span></header>
      <div className="progress-body">
        <h1>Your data never leaves this window.</h1>
        <ol className="progress-stages">
          {steps.map(({ id, name }, index) => <li key={id} className={index < current ? 'is-done' : undefined} aria-current={index === current ? 'step' : undefined}>{name}</li>)}
        </ol>
        <div className="progress-track" role="progressbar" aria-label="Import progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
          <span style={{ width: `${value}%` }} />
        </div>
        <p className="progress-stage tabular-nums" role="status">{progress.stage === 'messages' ? `${label} · ${progress.current}/${progress.total}` : label}</p>
        <p className="muted">A large export may take a while. Nothing gets uploaded in the meantime.</p>
        <Keycap onClick={onCancel}>Cancel import</Keycap>
      </div>
    </main>
  )
}

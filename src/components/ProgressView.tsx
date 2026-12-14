import { RadioTower } from 'lucide-react'
import type { ImportProgress } from '../import/packageTypes'

interface Props { progress: ImportProgress; onCancel: () => void }

export function ProgressView({ progress, onCancel }: Props) {
  const label = progress.stage === 'metadata'
    ? 'Reading your profile and mapping channels'
    : progress.stage === 'messages'
      ? `Reading your signals · ${progress.current}/${progress.total}`
      : progress.stage === 'activity'
        ? 'Reading activity'
        : 'Tuning the final frequency'
  const value = progress.total ? Math.round(progress.current / progress.total * 100) : 5
  return (
    <main className="progress-view">
      <div className="progress-transmission" aria-hidden="true"><RadioTower size={48} strokeWidth={1.4} /><i /><i /><i /></div>
      <p className="micro-label">Local analysis</p>
      <h1>Your data never leaves this window.</h1>
      <p className="progress-stage" role="status">{label}</p>
      <div className="progress-track" role="progressbar" aria-label="Import progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <span style={{ width: `${value}%` }} />
      </div>
      <p className="muted">A large export may take a while. Nothing gets uploaded in the meantime.</p>
      <button className="button button-quiet" type="button" onClick={onCancel}>Cancel import</button>
    </main>
  )
}

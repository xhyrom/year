export interface Fact {
  label: string
  /** null means the export never recorded it, shown as "unknown". */
  value: string | null
  note?: string
  /** Puts a red marker next to the value. */
  marked?: boolean
}

export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="fact-list">
      {facts.map(({ label, value, note, marked }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="tabular-nums">
            {value === null ? <span className="fact-unknown">unknown</span> : <strong className={marked ? 'fact-marked' : undefined}>{value}</strong>}
            {note && <small>{note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

import { useId, useState } from 'react'

const COLLAPSED_ROWS = 5

interface RankedTableProps {
  caption: string
  columns: string[]
  /** `note` is quiet text under the label. */
  rows: { label: string; value: string; share?: number; note?: string }[]
  expandable?: boolean
}

export function RankedTable({ caption, columns, rows, expandable = false }: RankedTableProps) {
  const [expanded, setExpanded] = useState(false)
  const bodyId = useId()
  const canToggle = expandable && rows.length > COLLAPSED_ROWS
  const visible = canToggle && !expanded ? rows.slice(0, COLLAPSED_ROWS) : rows

  return (
    <div className="ranked-table">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
        </thead>
        <tbody id={bodyId}>
          {visible.map(({ label, value, share, note }, index) => (
            // names can repeat (and all match when anonymised), so the rank is part of the key
            <tr key={`${index}-${label}`}>
              <th scope="row">{label}{note && <small>{note}</small>}</th>
              <td className="tabular-nums">
                {share !== undefined && (
                  <span className="ranked-bar" style={{ width: `${Math.min(Math.max(share, 0), 1) * 100}%` }} aria-hidden="true" />
                )}
                <span>{value}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {canToggle && (
        <button type="button" className="ranked-toggle" aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(!expanded)}>
          {expanded ? `Show top ${COLLAPSED_ROWS}` : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  )
}

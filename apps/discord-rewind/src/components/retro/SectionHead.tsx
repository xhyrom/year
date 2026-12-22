export function SectionHead({ index, title, note }: { index: string; title: string; note?: string }) {
  return (
    <header className="section-head">
      <span className="section-head-chip tabular-nums">{index}</span>
      <h2>{title}</h2>
      {note && <p>{note}</p>}
    </header>
  )
}

export function KpiRow({ items }: { items: { label: string; value: string; accent?: boolean }[] }) {
  return (
    <dl className="kpi-row">
      {items.map(({ label, value, accent }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={accent ? 'tabular-nums kpi-accent' : 'tabular-nums'}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

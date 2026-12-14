interface Props { years: number[]; selected: number; onChange: (year: number) => void }

export function PeriodPicker({ years, selected, onChange }: Props) {
  return (
    <label className="period-picker">
      <span>Year on air</span>
      <select aria-label="Choose year" value={selected} onChange={(event) => onChange(Number(event.target.value))}>
        {years.map((year) => <option key={year} value={year}>{year}</option>)}
      </select>
    </label>
  )
}

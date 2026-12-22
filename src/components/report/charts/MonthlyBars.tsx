import { ColumnBars } from './ColumnBars'

const columns = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  .map((name) => ({ name, tick: name.slice(0, 3) }))

export function MonthlyBars({ values }: { values: number[] }) {
  return <ColumnBars className="chart-months" subject="Messages by month" peakName="Busiest month" columns={columns} values={values} />
}

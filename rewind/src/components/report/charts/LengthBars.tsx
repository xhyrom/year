import { ColumnBars } from './ColumnBars'

const columns = ['1', '2–5', '6–20', '21–50', '51+'].map((tick) => ({ name: tick === '1' ? '1 word' : `${tick} words`, tick }))

/** Messages by their number of words, in the buckets of `HabitStats.lengthBuckets`. */
export function LengthBars({ values }: { values: number[] }) {
  return <ColumnBars className="chart-lengths" subject="Messages by length" peakName="Most common" columns={columns} values={values} />
}

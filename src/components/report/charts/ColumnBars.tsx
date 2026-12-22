import { ChartFrame } from './ChartFrame'
import { barLength, messagesText, peakIndex, peakSummary } from './chartUtils'

const width = 480
const height = 196
const baseline = 172
const plot = 160

interface ColumnBarsProps {
  className: string
  /** Opening of the text alternative, such as "Messages by month". */
  subject: string
  /** What the largest bar is called there, such as "Busiest month". */
  peakName: string
  columns: { name: string; tick: string }[]
  values: number[]
}

/** Message counts as vertical bars with a tick under each and the largest marked. */
export function ColumnBars({ className, subject, peakName, columns, values }: ColumnBarsProps) {
  const peak = peakIndex(values)
  const slot = width / columns.length
  const inset = slot / 5
  return (
    <ChartFrame className={`chart-columns ${className}`} label={peakSummary(subject, peakName, columns.map(({ name }) => name), values)} width={width} height={height}>
      {(point) => (
        <>
          <line className="chart-axis" x1={0} x2={width} y1={baseline} y2={baseline} />
          {columns.map(({ name, tick }, index) => {
            const x = index * slot
            const length = barLength(values[index], values, plot)
            return (
              <g key={name} {...point(`${name} · ${messagesText(values[index])}`, x + slot / 2, baseline - length - 6)}>
                <rect className="chart-hit" x={x} y={0} width={slot} height={height} />
                <rect className={index === peak ? 'chart-bar chart-peak' : 'chart-bar'} x={x + inset} y={baseline - length} width={slot - inset * 2} height={length} />
                <text x={x + slot / 2} y={190} textAnchor="middle">{tick}</text>
              </g>
            )
          })}
        </>
      )}
    </ChartFrame>
  )
}

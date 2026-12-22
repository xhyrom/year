import { barLength, ChartFrame, messagesText, peakIndex, peakSummary } from './chartUtils'

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const row = 30
const barStart = 44
const barFull = 236
const width = 360
const number = new Intl.NumberFormat('en-GB')

export function WeekdayGrid({ values }: { values: number[] }) {
  const peak = peakIndex(values)
  return (
    <ChartFrame className="chart-weekdays" label={peakSummary('Messages by weekday', 'Busiest day', weekdays, values)} width={width} height={row * 7}>
      {(point) => values.map((value, day) => {
        const y = day * row
        const length = barLength(value, values, barFull)
        return (
          <g key={weekdays[day]} {...point(`${weekdays[day]} · ${messagesText(value)}`, barStart + length, y + 4)}>
            <rect className="chart-hit" x={0} y={y} width={width} height={row} />
            <text x={0} y={y + 20}>{weekdays[day].slice(0, 3)}</text>
            <rect className={day === peak ? 'chart-bar chart-peak' : 'chart-bar'} x={barStart} y={y + 8} width={length} height={14} />
            <text x={width} y={y + 20} textAnchor="end">{number.format(value)}</text>
            <line className="chart-rule" x1={0} x2={width} y1={y + row} y2={y + row} />
          </g>
        )
      })}
    </ChartFrame>
  )
}

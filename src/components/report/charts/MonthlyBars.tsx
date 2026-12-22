import { ChartFrame } from './ChartFrame'
import { barLength, messagesText, peakIndex, peakSummary } from './chartUtils'

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const slot = 40
const baseline = 172
const plot = 160

export function MonthlyBars({ values }: { values: number[] }) {
  const peak = peakIndex(values)
  return (
    <ChartFrame className="chart-months" label={peakSummary('Messages by month', 'Busiest month', months, values)} width={slot * 12} height={196}>
      {(point) => (
        <>
          <line className="chart-axis" x1={0} x2={slot * 12} y1={baseline} y2={baseline} />
          {values.map((value, month) => {
            const x = month * slot
            const length = barLength(value, values, plot)
            return (
              <g key={months[month]} {...point(`${months[month]} · ${messagesText(value)}`, x + slot / 2, baseline - length - 6)}>
                <rect className="chart-hit" x={x} y={0} width={slot} height={196} />
                <rect className={month === peak ? 'chart-bar chart-peak' : 'chart-bar'} x={x + 8} y={baseline - length} width={slot - 16} height={length} />
                <text x={x + slot / 2} y={190} textAnchor="middle">{months[month].slice(0, 3)}</text>
              </g>
            )
          })}
        </>
      )}
    </ChartFrame>
  )
}

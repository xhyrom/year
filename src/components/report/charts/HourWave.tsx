import { ChartFrame } from './ChartFrame'
import { messagesText, peakIndex, peakSummary } from './chartUtils'

const hours = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`)
const ticks = [0, 6, 12, 18, 23]
const slot = 20
const width = slot * 24
const height = 210
const baseline = 182
const plot = 150

export function HourWave({ values }: { values: number[] }) {
  const peak = peakIndex(values)
  const max = Math.max(1, ...values)
  const points = values.map((value, hour) => ({ x: (hour + .5) * slot, y: baseline - value / max * plot }))
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ')
  return (
    <ChartFrame className="chart-hours" label={peakSummary('Messages by hour of day', 'Peak hour', hours, values)} width={width} height={height}>
      {(point) => (
        <>
          <polygon className="chart-area" points={`${points[0].x},${baseline} ${line} ${points[points.length - 1].x},${baseline}`} />
          <polyline className="chart-line" points={line} />
          <line className="chart-axis" x1={0} x2={width} y1={baseline} y2={baseline} />
          {ticks.map((hour) => <text key={hour} x={points[hour].x} y={height - 8} textAnchor="middle">{hour}</text>)}
          {peak >= 0 && (
            <>
              <circle className="chart-peak" cx={points[peak].x} cy={points[peak].y} r={5} />
              {/* anchored by its share of the width, so it never leaves the drawing */}
              <text className="chart-peak-label" x={points[peak].x} y={points[peak].y - 12} textAnchor={peak < 3 ? 'start' : peak > 20 ? 'end' : 'middle'}>Peak {hours[peak]}</text>
            </>
          )}
          {values.map((value, hour) => (
            <g key={hours[hour]} {...point(`${hours[hour]} · ${messagesText(value)}`, points[hour].x, points[hour].y - 8)}>
              <rect className="chart-hit" x={hour * slot} y={0} width={slot} height={baseline} />
              <circle className="chart-dot" cx={points[hour].x} cy={points[hour].y} r={3.5} />
            </g>
          ))}
        </>
      )}
    </ChartFrame>
  )
}

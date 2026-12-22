import { formatStatsDay } from '../../../domain/format'
import { ChartFrame, messagesText } from './chartUtils'

const cell = 11
const step = 13
const left = 30
const top = 18
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const fills = ['var(--tint)', 'var(--red-soft)', '#ee9ca7', '#dd5565', 'var(--red)']
const number = new Intl.NumberFormat('en-GB')

/** Every day of the year placed in Monday-first week columns; UTC keeps the arithmetic free of clock changes. */
function calendar(year: number) {
  const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7
  const length = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000
  return Array.from({ length }, (_, index) => {
    const date = new Date(Date.UTC(year, 0, index + 1))
    return {
      date: date.toISOString().slice(0, 10),
      month: date.getUTCMonth(),
      monthStart: date.getUTCDate() === 1,
      week: Math.floor((offset + index) / 7),
      weekday: (offset + index) % 7,
    }
  })
}

export function YearHeatmap({ year, daily }: { year: number; daily: { date: string; count: number }[] }) {
  const counts = new Map(daily.map(({ date, count }) => [date, count]))
  const days = calendar(year)
  const weeks = days[days.length - 1].week + 1
  const max = Math.max(1, ...daily.map(({ count }) => count))
  const total = daily.reduce((sum, { count }) => sum + count, 0)
  const busiest = daily.reduce<{ date: string; count: number } | null>((best, entry) => entry.count > (best?.count ?? 0) ? entry : best, null)
  const summary = busiest
    ? `Messages per day in ${year}: ${messagesText(total)} on ${number.format(daily.length)} active ${daily.length === 1 ? 'day' : 'days'}. Busiest day: ${formatStatsDay(busiest.date)} with ${messagesText(busiest.count)}.`
    : `Messages per day in ${year}: no messages.`

  return (
    <ChartFrame className="chart-heatmap" label={summary} width={left + weeks * step} height={top + 7 * step}>
      {(point) => (
        <>
          {weekdays.map((name, row) => <text key={name} x={0} y={top + row * step + 9}>{name}</text>)}
          {days.filter((day) => day.monthStart).map((day) => <text key={day.month} x={left + day.week * step} y={11}>{months[day.month]}</text>)}
          {days.map(({ date, week, weekday }) => {
            const count = counts.get(date) ?? 0
            const x = left + week * step
            const y = top + weekday * step
            return (
              <rect key={date} className="chart-day" x={x} y={y} width={cell} height={cell} fill={fills[Math.ceil(count / max * 4)]} data-date={date} data-week={week} data-weekday={weekday}
                {...point(`${formatStatsDay(date)} · ${messagesText(count)}`, x + cell / 2, y - 4)} />
            )
          })}
        </>
      )}
    </ChartFrame>
  )
}

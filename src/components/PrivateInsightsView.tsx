import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { MoneyTotal, PrivateCounters, PrivateInsights } from '../domain/rewind'

interface Props { insights: PrivateInsights; year: number; source: 'demo' | 'package'; onBack: () => void; onOpenStudio: () => void }

const number = new Intl.NumberFormat('en-GB')

const counterRows: { key: keyof PrivateCounters; label: string }[] = [
  { key: 'notificationClicks', label: 'Notification clicks' },
  { key: 'appCrashes', label: 'App crashes' },
  { key: 'logins', label: 'Successful logins' },
  { key: 'captchas', label: 'Captchas shown' },
  { key: 'emailsOpened', label: 'Emails opened' },
  { key: 'nitroUpsells', label: 'Nitro offers shown' },
  { key: 'messagesReported', label: 'Messages reported' },
]

const ageRows = [
  { key: 'estimatedAgeGroup', label: 'Estimated age group', note: 'from an age check you completed.' },
  { key: 'inferredAgeGroup', label: 'Inferred age group', note: "Discord's model guess used for safety." },
  { key: 'predictedAge', label: 'Predicted age', note: 'another model estimate used to tailor features.' },
] as const

function money(total: MoneyTotal | undefined): string {
  if (!total) return '—'
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency: total.currency }).format(total.amount)
  } catch {
    return `${number.format(total.amount)} ${total.currency}`
  }
}

function MoneyAmount({ total }: { total: MoneyTotal | undefined }) {
  return <>{money(total)}{total && <small> · {number.format(total.count)} {total.count === 1 ? 'payment' : 'payments'}</small>}</>
}

const count = (value: number | null | undefined) => (value === null || value === undefined ? 'unknown' : number.format(value))

export function PrivateInsightsView({ insights, year, source, onBack, onOpenStudio }: Props) {
  const yearData = insights.years[year]
  const yearSpend = yearData?.spend ?? []
  const allSpend = insights.allTime.spend
  const currencies = [...new Set([...yearSpend, ...allSpend].map((total) => total.currency))]
  const yearCounters = yearData?.counters ?? null
  const allCounters = insights.allTime.counters
  const age = insights.ageSignals
  const ageEntries = age ? ageRows.filter((row) => age[row.key]) : []
  const account = insights.account
  const traits = insights.adTraits

  const hasSpend = currencies.length > 0
  const hasCounters = yearCounters !== null || allCounters !== null
  const hasAge = ageEntries.length > 0
  const hasTraits = traits !== null && traits.length > 0
  const nothing = !hasSpend && !hasCounters && !hasAge && !account && !hasTraits

  return (
    <div className="private-view">
      <section className="private-intro">
        <div className="private-nav">
          <button className="text-button" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />Back to recap</button>
          <button className="text-button" type="button" onClick={onOpenStudio}>Open Card Studio<ArrowRight size={17} aria-hidden="true" /></button>
        </div>
        <h1>What Discord knows</h1>
        <p className="private-promise">This section stays on your screen. It is never added to cards or downloads.</p>
        {source === 'demo' && <p className="private-demo">This is a demo. These account values are fictional.</p>}
        {nothing && <p className="private-empty">This package holds no extra account data for this year.</p>}
      </section>

      {hasSpend && (
        <section className="private-block" aria-labelledby="private-spend">
          <h2 id="private-spend">Spend</h2>
          <table className="private-table">
            <thead><tr><th scope="col">Currency</th><th scope="col">{year}</th><th scope="col">All time</th></tr></thead>
            <tbody>
              {currencies.map((currency) => (
                <tr key={currency}>
                  <th scope="row">{currency}</th>
                  <td data-column="year"><MoneyAmount total={yearSpend.find((total) => total.currency === currency)} /></td>
                  <td data-column="all-time"><MoneyAmount total={allSpend.find((total) => total.currency === currency)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {hasCounters && (
        <section className="private-block" aria-labelledby="private-counters">
          <h2 id="private-counters">Activity counters</h2>
          <table className="private-table">
            <thead><tr><th scope="col">Counter</th><th scope="col">{year}</th><th scope="col">All time</th></tr></thead>
            <tbody>
              {counterRows.map(({ key, label }) => (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  <td data-column="year">{count(yearCounters?.[key])}</td>
                  <td data-column="all-time">{count(allCounters?.[key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {hasAge && age && (
        <section className="private-block" aria-labelledby="private-age">
          <h2 id="private-age">Age signals</h2>
          <dl className="private-age">
            {ageEntries.map((row) => (
              <div key={row.key}>
                <dt>{row.label}</dt>
                <dd><strong>{age[row.key]}</strong><span>{row.note}</span></dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {account && (
        <section className="private-block" aria-labelledby="private-account">
          <h2 id="private-account">Account</h2>
          <dl className="private-account">
            <div><dt>Friends</dt><dd>{number.format(account.friends)}</dd></div>
            <div><dt>Blocked</dt><dd>{number.format(account.blocked)}</dd></div>
          </dl>
          {account.connections.length > 0 && (
            <ul className="private-connections" aria-label="Connected accounts">
              {account.connections.map((connection) => <li key={connection.type}><span>{connection.type}</span><strong>{number.format(connection.count)}</strong></li>)}
            </ul>
          )}
        </section>
      )}

      {hasTraits && traits && (
        <section className="private-block" aria-labelledby="private-traits">
          <h2 id="private-traits">Ad traits</h2>
          {traits.map((trait) => (
            <div className="private-trait" key={trait.label}>
              <h3>{trait.label}</h3>
              <ul className="private-chips">{trait.values.map((value) => <li key={value}>{value}</li>)}</ul>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

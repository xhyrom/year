import { ArrowLeft } from 'lucide-react'
import type { MoneyTotal, PrivateCounters, PrivateInsights } from '../domain/rewind'
import { FactList } from './report/sections/FactList'
import { Keycap } from './retro/Keycap'
import { SectionHead } from './retro/SectionHead'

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
  return <>{money(total)}{total && <small>{number.format(total.count)} {total.count === 1 ? 'payment' : 'payments'}</small>}</>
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
  const ageFacts = ageRows.flatMap(({ key, label, note }) => age?.[key] ? [{ label, value: age[key], note }] : [])
  const account = insights.account
  const traits = insights.adTraits ?? []

  const visible = [
    currencies.length > 0 && 'spend',
    (yearCounters !== null || allCounters !== null) && 'counters',
    ageFacts.length > 0 && 'age',
    account !== null && 'account',
    traits.length > 0 && 'traits',
  ].filter((id) => id !== false)
  const index = (id: string) => String(visible.indexOf(id) + 1).padStart(2, '0')
  const shows = (id: string) => visible.includes(id)

  return (
    <div className="private-view">
      <section className="private-intro">
        <div className="private-nav">
          <button className="text-button" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />Back to recap</button>
          <Keycap onClick={onOpenStudio}>Open Card Studio</Keycap>
        </div>
        <h1>What Discord knows</h1>
        <p className="private-promise">This section stays on your screen. It is never added to cards or downloads.</p>
        {source === 'demo' && <p className="private-demo">This is a demo. These account values are fictional.</p>}
        {visible.length === 0 && <p className="report-quiet">This package holds no extra account data for this year.</p>}
      </section>

      {(shows('spend') || shows('counters')) && (
        <div className="private-column">
          {shows('spend') && (
            <section aria-label="Spend">
              <SectionHead index={index('spend')} title="Spend" note="completed payments" />
              <table className="tt">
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

          {shows('counters') && (
            <section aria-label="Activity counters">
              <SectionHead index={index('counters')} title="Activity counters" note="from the activity log" />
              <table className="tt">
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
        </div>
      )}

      {(shows('age') || shows('account')) && (
        <div className="private-column">
          {shows('age') && (
            <section aria-label="Age signals">
              <SectionHead index={index('age')} title="Age signals" note="estimates, not your birthday" />
              <div className="report-panel"><FactList facts={ageFacts} /></div>
            </section>
          )}

          {account && (
            <section aria-label="Account">
              <SectionHead index={index('account')} title="Account" />
              <div className="report-panel">
                <FactList facts={[{ label: 'Friends', value: number.format(account.friends) }, { label: 'Blocked', value: number.format(account.blocked) }]} />
                {account.connections.length > 0 && (
                  <ul className="trait-chips private-connections" aria-label="Connected accounts">
                    {account.connections.map((connection) => <li key={connection.type}><span>{connection.type}</span> <strong>{number.format(connection.count)}</strong></li>)}
                  </ul>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {shows('traits') && (
        <section className="private-traits" aria-label="Ad traits">
          <SectionHead index={index('traits')} title="Ad traits" note="labels used to pick ads" />
          <div className="trait-groups">
            {traits.map((trait) => (
              <div className="report-panel" key={trait.label}>
                <h3>{trait.label}</h3>
                <ul className="trait-chips" aria-label={trait.label}>{trait.values.map((value) => <li key={value}>{value}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

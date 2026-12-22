import { LockKeyhole, Play } from 'lucide-react'
import { deriveArchetype } from '../domain/archetypes'
import { createDemoAnalysis } from '../domain/demo'
import { formatCount, formatDuration, formatPercent } from '../domain/format'
import { defaultMascotFor, MASCOT_PALETTES } from '../domain/mascot'
import { ImportDropzone } from './ImportDropzone'
import { Mascot } from './mascot/Mascot'
import { number } from './report/charts/chartUtils'
import { YearHeatmap } from './report/charts/YearHeatmap'
import { FactList } from './report/sections/FactList'
import type { Fact } from './report/sections/FactList'
import { KpiRow } from './retro/KpiRow'
import { RedLoop } from './retro/RedLoop'
import { SectionHead } from './retro/SectionHead'
import { Stamp } from './retro/Stamp'

interface Props { onFile: (file: File) => void; onDemo: () => void; error: string | null }

function buildSample() {
  const { profile, years, yearOptions } = createDemoAnalysis()
  const stats = years[yearOptions[0]]
  const archetype = deriveArchetype(stats)
  return { stats, archetype, mascot: defaultMascotFor(archetype.id, `${profile.id}-${stats.year}`) }
}

let cachedSample: ReturnType<typeof buildSample> | undefined
/** The demo year never changes, so it is counted once, on the first visit to this page. */
const getSample = () => (cachedSample ??= buildSample())

function BroadcastTicket() {
  const { stats, archetype, mascot } = getSample()
  const facts: Fact[] = [
    { label: 'Sent after dark', value: formatPercent(stats.nightRatio), marked: true },
    { label: 'Longest streak', value: formatCount(stats.longestStreak, 'day') },
  ]
  const longestCall = stats.activity?.voice?.longest
  if (longestCall) facts.push({ label: 'Longest call', value: formatDuration(longestCall.minutes) })
  return (
    <aside className="ticket" aria-label="Sample broadcast ticket">
      <i className="ticket-mark" aria-hidden="true" /><i className="ticket-mark" aria-hidden="true" />
      <div className="ticket-body">
        <p className="ticket-head"><strong>Broadcast ticket</strong><span className="tabular-nums">{stats.year}</span></p>
        <div className="ticket-portrait" style={{ background: MASCOT_PALETTES[mascot.palette].background }}><Mascot config={mascot} decorative /><Stamp>on air</Stamp></div>
        <p className="ticket-name"><strong>{archetype.title}</strong><span>{archetype.subtitle}</span></p>
        <FactList facts={facts} />
      </div>
    </aside>
  )
}

function SampleReport() {
  const { stats } = getSample()
  const { activity } = stats
  const kpis = [{ label: 'Messages', value: number.format(stats.messageCount), accent: true }, { label: 'Active days', value: number.format(stats.activeDays) }]
  if (activity?.voice) kpis.push({ label: 'In voice', value: formatDuration(activity.voice.minutes) })
  if (activity?.reactions) kpis.push({ label: 'Reactions added', value: number.format(activity.reactions.count) })
  return (
    <section className="landing-sample" aria-label="Sample report">
      <SectionHead index={String(stats.year)} title="What a report looks like" note="sample data from the demo" />
      <div className="landing-sample-grid">
        <KpiRow items={kpis} />
        <div className="report-panel">
          <h3>Every day of {stats.year}</h3>
          <div className="heatmap-scroll"><YearHeatmap year={stats.year} daily={stats.daily} /></div>
        </div>
      </div>
    </section>
  )
}

export function Landing({ onFile, onDemo, error }: Props) {
  return (
    <div className="landing">
      <header className="masthead">
        <a className="wordmark" href="./" aria-label="Rewind home"><span>re</span><i>/</i>wind</a>
        <span className="local-chip"><LockKeyhole size={14} aria-hidden="true" /> 100% local</span>
      </header>

      <main className="landing-body">
        <section className="landing-hero">
          <div className="hero-copy">
            <h1>Your year.{' '}<br />Your <RedLoop>signal.</RedLoop></h1>
            <p className="hero-intro">See when your channels came alive, which places kept you on frequency, and which archetype you became. Based entirely on your own messages.</p>
            <ImportDropzone onFile={onFile} />
            {error && <div className="import-error" role="alert"><strong>This import did not work.</strong><p>{error}</p></div>}
            <p className="demo-row">No export at hand? <button className="text-button" type="button" onClick={onDemo}><Play size={13} fill="currentColor" aria-hidden="true" />Launch demo</button></p>
            <p className="privacy-line">No account. No uploads. Message content becomes numbers right in your browser and disappears when you close the window.</p>
            <details className="export-help"><summary>How do I get my Discord Data Package?</summary><ol><li>In Discord, open User Settings → Data & Privacy.</li><li>Choose “Request all of my data” and select JSON.</li><li>When your ZIP arrives by email, drop it here. No need to unzip.</li></ol></details>
          </div>
          <BroadcastTicket />
        </section>
        <SampleReport />
      </main>

      <footer className="landing-footer"><span>Independent project. Not affiliated with Discord.</span><span>Built with respect for your data.</span></footer>
    </div>
  )
}

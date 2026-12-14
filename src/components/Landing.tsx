import { ArrowUpRight, LockKeyhole, Play, ScanLine, ShieldCheck } from 'lucide-react'
import { ImportDropzone } from './ImportDropzone'

interface Props { onFile: (file: File) => void; onDemo: () => void; error: string | null }

function SignalArtwork() {
  return (
    <div className="signal-art" aria-hidden="true">
      <div className="broadcast-caption"><span><i /> on air / 2025</span><ScanLine size={18} /></div>
      <div className="signal-orbit orbit-one" />
      <div className="signal-orbit orbit-two" />
      <svg className="signal-creature" viewBox="0 0 360 350" fill="none">
        <path d="M170 68V37M170 37L139 22M170 37L202 20" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
        <circle cx="137" cy="21" r="9" fill="#F2D76E" />
        <circle cx="203" cy="19" r="9" fill="#FF826E" />
        <path d="M87 112C101 74 142 55 188 60C250 66 287 107 280 170C274 228 239 264 173 267L115 302L123 253C83 233 63 198 70 158C73 140 79 124 87 112Z" fill="#E4EDF2" stroke="#14213D" strokeWidth="7" />
        <path d="M107 124C124 97 155 86 191 90C228 94 250 115 250 152" stroke="#B9C6D0" strokeWidth="4" strokeLinecap="round" />
        <rect x="110" y="137" width="35" height="44" rx="17.5" fill="#14213D" />
        <rect x="205" y="137" width="35" height="44" rx="17.5" fill="#14213D" />
        <circle cx="129" cy="149" r="6" fill="#F2D76E" /><circle cx="224" cy="149" r="6" fill="#F2D76E" />
        <path d="M142 209C159 222 181 224 202 207" stroke="#14213D" strokeWidth="7" strokeLinecap="round" />
        <path d="M84 173L51 161M275 182L309 173" stroke="#14213D" strokeWidth="7" strokeLinecap="round" />
      </svg>
      <div className="floating-ping ping-one">🔥 × 846</div>
      <div className="floating-ping ping-two">most active / 01:47</div>
      <div className="signal-name"><span>archetype</span><strong>Night Owl</strong><small>Level 24 · Rarity 91</small></div>
      <div className="broadcast-footer"><span>signal found</span><div><i /><i /><i /><i /><i /></div><b>∞</b></div>
    </div>
  )
}

export function Landing({ onFile, onDemo, error }: Props) {
  return (
    <main className="landing">
      <header className="landing-nav">
        <a className="wordmark" href="./" aria-label="Rewind home"><span>re</span><i>/</i>wind</a>
        <div className="local-badge"><LockKeyhole size={14} aria-hidden="true" /> 100% local</div>
      </header>

      <section className="landing-hero">
        <div className="hero-copy">
          <p className="hero-kicker"><span>Your digital year,</span> no guesswork.</p>
          <h1>Your year.<br /><span>Your signal.</span></h1>
          <p className="hero-intro">Find out when your channels came alive, which places kept you on frequency, and which archetype you became. Based entirely on your own messages.</p>
          <ImportDropzone onFile={onFile} />
          {error && <div className="import-error" role="alert"><strong>This import did not work.</strong><p>{error}</p></div>}
          <div className="demo-row"><span>No export at hand?</span><button className="text-button" type="button" onClick={onDemo}><Play size={15} fill="currentColor" aria-hidden="true" /> Launch demo <ArrowUpRight size={16} /></button></div>
          <div className="privacy-line"><ShieldCheck size={18} aria-hidden="true" /><p>No account. No uploads. Message content becomes numbers right in your browser and disappears when you close the window.</p></div>
          <details className="export-help"><summary>How do I get my Discord Data Package?</summary><ol><li>In Discord, open User Settings → Data & Privacy.</li><li>Choose “Request all of my data” and select JSON.</li><li>When your ZIP arrives by email, drop it here. No need to unzip.</li></ol></details>
        </div>
        <div className="hero-stage"><SignalArtwork /><div className="stage-note"><span>your own archetype</span><span>cards to share</span><span>real data</span></div></div>
      </section>
      <footer className="landing-footer"><span>Independent project. Not affiliated with Discord.</span><span>Built with respect for your data.</span></footer>
    </main>
  )
}

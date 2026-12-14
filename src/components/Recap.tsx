import { ArrowLeft, ArrowRight, Images, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, TouchEvent } from 'react'
import type { MascotConfig } from '../domain/mascot'
import type { ArchetypeResult, PeriodStats } from '../domain/rewind'
import { RecapScene } from './recapScenes'

const titles = ['Opening', 'Volume', 'Places', 'Rhythm', 'Emoji', 'Achievements', 'Archetype']

interface Props {
  stats: PeriodStats
  archetype: ArchetypeResult
  mascot: MascotConfig
  onMascotChange: (config: MascotConfig) => void
  onOpenStudio: () => void
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const change = () => setReduced(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  return reduced
}

export function Recap(props: Props) {
  const [scene, setScene] = useState(0)
  const touchStart = useRef<number | null>(null)
  const reduced = useReducedMotion()
  const goTo = (next: number) => setScene(Math.max(0, Math.min(6, next)))

  const keyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) event.preventDefault()
    if (event.key === 'ArrowRight') goTo(scene + 1)
    if (event.key === 'ArrowLeft') goTo(scene - 1)
    if (event.key === 'Home') goTo(0)
    if (event.key === 'End') goTo(6)
  }
  const touchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStart.current === null) return
    const delta = event.changedTouches[0].clientX - touchStart.current
    if (Math.abs(delta) > 45) goTo(scene + (delta < 0 ? 1 : -1))
    touchStart.current = null
  }

  return (
    <section className="recap-shell" role="region" aria-label="Discord Rewind" data-testid="recap-preview" data-motion={reduced ? 'reduced' : 'full'} data-scene={scene} tabIndex={0} onKeyDown={keyDown} onTouchStart={(event) => { touchStart.current = event.changedTouches[0].clientX }} onTouchEnd={touchEnd}>
      <header className="recap-rail"><div className="recap-progress" aria-label="Recap progress">{titles.map((title, index) => <button key={title} type="button" aria-label={`Scene ${index + 1} of 7: ${title}`} aria-current={index === scene ? 'step' : undefined} onClick={() => goTo(index)}><i /><span>{title}</span></button>)}</div>{scene < 6 && <button className="text-button skip-button" type="button" onClick={() => goTo(6)}><SkipForward size={14} aria-hidden="true" />Skip to archetype</button>}</header>
      <div className="recap-stage" key={`${props.stats.year}-${scene}`}><RecapScene {...props} scene={scene} /></div>
      <footer className="recap-controls"><button className="button button-quiet" type="button" disabled={scene === 0} onClick={() => goTo(scene - 1)}><ArrowLeft size={17} aria-hidden="true" />Back</button><span>{String(scene + 1).padStart(2, '0')} / 07</span>{scene < 6 ? <button className="button button-primary" type="button" onClick={() => goTo(scene + 1)}>Next scene<ArrowRight size={17} aria-hidden="true" /></button> : <button className="button button-primary" type="button" onClick={props.onOpenStudio}><Images size={17} aria-hidden="true" />Open Card Studio</button>}</footer>
    </section>
  )
}

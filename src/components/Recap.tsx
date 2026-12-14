import { ArrowLeft, ArrowRight, Images, SkipForward } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, TouchEvent } from 'react'
import type { MascotConfig } from '../domain/mascot'
import type { ArchetypeResult, PeriodStats } from '../domain/rewind'
import { RecapScene } from './recapScenes'
import { sceneList } from './sceneList'

interface Props {
  stats: PeriodStats
  archetype: ArchetypeResult
  mascot: MascotConfig
  onMascotChange: (config: MascotConfig) => void
  onOpenStudio: () => void
  onOpenPrivate: () => void
  warnings: string[]
  activityStream: 'analytics' | 'reporting' | null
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
  const scenes = useMemo(() => sceneList(props.stats), [props.stats])
  const last = scenes.length - 1
  const current = Math.min(scene, last)
  const pad = (value: number) => String(value).padStart(2, '0')
  const goTo = (next: number) => setScene(Math.max(0, Math.min(last, next)))

  const keyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) event.preventDefault()
    if (event.key === 'ArrowRight') goTo(current + 1)
    if (event.key === 'ArrowLeft') goTo(current - 1)
    if (event.key === 'Home') goTo(0)
    if (event.key === 'End') goTo(last)
  }
  const touchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStart.current === null) return
    const delta = event.changedTouches[0].clientX - touchStart.current
    if (Math.abs(delta) > 45) goTo(current + (delta < 0 ? 1 : -1))
    touchStart.current = null
  }

  return (
    <section className="recap-shell" role="region" aria-label="Discord Rewind" data-testid="recap-preview" data-motion={reduced ? 'reduced' : 'full'} data-scene={current} data-scene-id={scenes[current].id} tabIndex={0} onKeyDown={keyDown} onTouchStart={(event) => { touchStart.current = event.changedTouches[0].clientX }} onTouchEnd={touchEnd}>
      <header className="recap-rail"><div className="recap-progress" aria-label="Recap progress">{scenes.map(({ id, title }, index) => <button key={id} type="button" aria-label={`Scene ${index + 1} of ${scenes.length}: ${title}`} aria-current={index === current ? 'step' : undefined} onClick={() => goTo(index)}><i /><span>{title}</span></button>)}</div>{current < last && <button className="text-button skip-button" type="button" onClick={() => goTo(last)}><SkipForward size={14} aria-hidden="true" />Skip to archetype</button>}</header>
      <div className="recap-stage" key={`${props.stats.year}-${scenes[current].id}`}><RecapScene {...props} scene={scenes[current].id} /></div>
      <footer className="recap-controls"><button className="button button-quiet" type="button" disabled={current === 0} onClick={() => goTo(current - 1)}><ArrowLeft size={17} aria-hidden="true" />Back</button><span>{pad(current + 1)} / {pad(scenes.length)}</span>{current < last ? <button className="button button-primary" type="button" onClick={() => goTo(current + 1)}>Next scene<ArrowRight size={17} aria-hidden="true" /></button> : <button className="button button-primary" type="button" onClick={props.onOpenStudio}><Images size={17} aria-hidden="true" />Open Card Studio</button>}</footer>
    </section>
  )
}

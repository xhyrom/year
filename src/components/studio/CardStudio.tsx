import { ArrowLeft, Check, Download, LoaderCircle, LockKeyhole, PackageOpen, Users } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { ArchetypeResult, CardFormat, CardTemplateId, PeriodStats } from '../../domain/rewind'
import type { MascotConfig } from '../../domain/mascot'
import { CARD_DIMENSIONS, CARD_PALETTES, availableTemplates, cardFileName } from '../../export/cardOptions'
import type { CardOptions, StudioPalette } from '../../export/cardOptions'
import { downloadBlob, exportCardPng } from '../../export/png'
import { exportCardsZip } from '../../export/zip'
import { Keycap } from '../retro/Keycap'
import { CardArtwork } from './cards'
import { ExportSurface } from './ExportSurface'

const templates: Array<{ id: CardTemplateId; name: string; description: string }> = [
  { id: 'portrait', name: 'Signal Portrait', description: 'broadcast ticket' },
  { id: 'frequency', name: 'Frequency', description: '24-hour timetable' },
  { id: 'orbit', name: 'Orbit', description: 'route map of top places' },
  { id: 'report', name: 'Field Report', description: 'dense timetable' },
  { id: 'on-air', name: 'On air', description: 'programme schedule' },
  { id: 'crew', name: 'Crew', description: 'sidekick and roster' },
]
const formats: Array<{ id: CardFormat; label: string }> = [{ id: 'story', label: 'Story 9:16' }, { id: 'portrait', label: 'Post 4:5' }, { id: 'square', label: 'Square 1:1' }]
const palettes: StudioPalette[] = ['paper', 'ink', 'red', 'amber']

interface Props { stats: PeriodStats; archetype: ArchetypeResult; mascot: MascotConfig; onBack: () => void; onOpenPrivate?: () => void }

export function CardStudio({ stats, archetype, mascot, onBack, onOpenPrivate }: Props) {
  const [chosen, setChosen] = useState<CardOptions>({ template: 'portrait', format: 'story', palette: 'paper', showNames: false, avatar: mascot })
  const templateIds = availableTemplates(stats)
  const offered = templates.filter((template) => templateIds.includes(template.id))
  const options: CardOptions = templateIds.includes(chosen.template) ? chosen : { ...chosen, template: 'portrait' }
  const [busy, setBusy] = useState<'single' | 'all' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [availableWidth, setAvailableWidth] = useState(520)
  const viewport = useRef<HTMLDivElement>(null)
  const exportRefs = useRef<Partial<Record<CardTemplateId, HTMLDivElement | null>>>({})
  const update = <K extends keyof CardOptions>(key: K, value: CardOptions[K]) => setChosen((current) => ({ ...current, [key]: value }))

  // Measured before the first paint, so a phone never sees the card at its desktop size.
  useLayoutEffect(() => {
    if (!viewport.current || typeof ResizeObserver === 'undefined') return
    setAvailableWidth(viewport.current.clientWidth)
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry.contentRect.width))
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])

  const dimensions = CARD_DIMENSIONS[options.format]
  const displayWidth = Math.max(240, Math.min(availableWidth, options.format === 'story' ? 440 : 650))
  const scale = displayWidth / dimensions.width

  const downloadCurrent = async () => {
    const element = exportRefs.current[options.template]
    if (!element || busy) return
    setBusy('single'); setError(null)
    try { downloadBlob(await exportCardPng(element, options), cardFileName(options.template, options.format, stats.year)) }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'The card could not be downloaded. Please try again.') }
    finally { setBusy(null) }
  }

  const downloadAll = async () => {
    if (busy) return
    setBusy('all'); setError(null)
    try {
      const records = []
      for (const template of templateIds) {
        const element = exportRefs.current[template]
        if (!element) throw new Error('The export area is not ready yet. Please try again.')
        const cardOptions = { ...options, template }
        records.push({ name: cardFileName(template, options.format, stats.year), blob: await exportCardPng(element, cardOptions) })
      }
      downloadBlob(await exportCardsZip(records), `rewind-${stats.year}-${options.format}-cards.zip`)
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'The card bundle could not be downloaded.') }
    finally { setBusy(null) }
  }

  return <div className="studio-shell">
    <header className="masthead studio-masthead"><span className="wordmark"><span>re</span><i>/</i>wind</span><div className="studio-back">{onOpenPrivate && <button className="text-button" type="button" onClick={onOpenPrivate}>What Discord knows</button>}<Keycap onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />Back to Rewind</Keycap></div></header>
    <main className="studio-layout">
      <section className="studio-stage">
        <div className="card-viewport" ref={viewport}><div className="preview-card" data-testid="preview-card" data-template={options.template} data-format={options.format} style={{ width: displayWidth, height: dimensions.height * scale }}><div className="preview-scaler" style={{ width: dimensions.width, height: dimensions.height, transform: `scale(${scale})` }}><CardArtwork stats={stats} archetype={archetype} options={options} /></div></div></div>
        <p className="export-size">PNG · {dimensions.width} × {dimensions.height} px · no message content</p>
      </section>
      <aside className="studio-controls">
        <div className="studio-controls-heading"><h1>Print your {stats.year}</h1><p>Choose a composition, pick the paper and download a crisp card. Everything happens here, not on a server.</p></div>
        <fieldset className="studio-group"><legend>Composition</legend><div className="template-options">{offered.map((template) => <button key={template.id} type="button" aria-label={`Design ${template.name}`} aria-pressed={options.template === template.id} onClick={() => update('template', template.id)}><span className={`template-icon icon-${template.id}`} /><span><strong>{template.name}</strong><small>{template.description}</small></span>{options.template === template.id && <Check size={15} aria-hidden="true" />}</button>)}</div></fieldset>
        <fieldset className="studio-group"><legend>Format</legend><div className="format-options">{formats.map((format) => <button key={format.id} type="button" aria-pressed={options.format === format.id} onClick={() => update('format', format.id)}>{format.label}</button>)}</div></fieldset>
        <fieldset className="studio-group"><legend>Palette</legend><div className="studio-palettes">{palettes.map((palette) => <button key={palette} type="button" aria-label={`Theme ${palette}`} aria-pressed={options.palette === palette} style={{ '--swatch': CARD_PALETTES[palette].background, '--swatch-accent': CARD_PALETTES[palette].accent, color: CARD_PALETTES[palette].foreground } as CSSProperties} onClick={() => update('palette', palette)}>{options.palette === palette && <Check size={17} strokeWidth={3} aria-hidden="true" />}</button>)}</div></fieldset>
        <label className="privacy-toggle"><input type="checkbox" checked={options.showNames} onChange={(event) => update('showNames', event.target.checked)} /><span className="toggle-track"><i /></span><Users size={18} aria-hidden="true" /><span><strong>Show names</strong><small>Off means neutral labels in every export.</small></span></label>
        <div className="local-export-note"><LockKeyhole size={16} aria-hidden="true" /><span>Exports contain no accounts, emails or message content.</span></div>
        {error && <p className="studio-error" role="alert">{error}</p>}
        <Keycap primary className="studio-download" disabled={busy !== null} onClick={downloadCurrent}>{busy === 'single' ? <LoaderCircle className="spin" size={19} /> : <Download size={19} />}Download PNG</Keycap>
        <Keycap className="studio-download-all" disabled={busy !== null} onClick={downloadAll}>{busy === 'all' ? <LoaderCircle className="spin" size={18} /> : <PackageOpen size={18} />}Download all {templateIds.length} cards</Keycap>
      </aside>
    </main>
    <div className="export-offscreen">{templateIds.map((template) => <ExportSurface key={template} id={`export-card-${template}`} format={options.format} ref={(element) => { exportRefs.current[template] = element }}><CardArtwork stats={stats} archetype={archetype} options={{ ...options, template }} /></ExportSurface>)}</div>
  </div>
}

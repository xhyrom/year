import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { MascotAccessory, MascotAntenna, MascotBackdrop, MascotBody, MascotConfig, MascotEyes, MascotMouth, MascotPalette } from '../../domain/mascot'
import { MASCOT_PALETTES } from '../../domain/mascot'

interface Props { config: MascotConfig; onChange: (config: MascotConfig) => void }
type Option<T extends string> = { value: T; label: string }

function ChoiceGroup<T extends string>({ legend, options, current, onSelect }: { legend: string; options: Option<T>[]; current: T; onSelect: (value: T) => void }) {
  return <fieldset className="mascot-group"><legend>{legend}</legend><div className="mascot-options">{options.map((option) => <button key={option.value} type="button" aria-label={option.label} aria-pressed={current === option.value} onClick={() => onSelect(option.value)}>{current === option.value && <Check size={12} aria-hidden="true" />}{option.label}</button>)}</div></fieldset>
}

export function MascotEditor({ config, onChange }: Props) {
  const update = <K extends keyof MascotConfig>(key: K, value: MascotConfig[K]) => onChange({ ...config, [key]: value })
  return (
    <div className="mascot-editor" aria-label="Mascot editor">
      <ChoiceGroup<MascotBody> legend="Shape" current={config.body} onSelect={(value) => update('body', value)} options={[{ value: 'bubble', label: 'Bubble' }, { value: 'round', label: 'Soft radio' }, { value: 'spiky', label: 'Sharp signal' }]} />
      <ChoiceGroup<MascotEyes> legend="Eyes" current={config.eyes} onSelect={(value) => update('eyes', value)} options={[{ value: 'bright', label: 'Curious eyes' }, { value: 'sleepy', label: 'Sleepy eyes' }, { value: 'star', label: 'Star eyes' }, { value: 'wink', label: 'Wink' }]} />
      <ChoiceGroup<MascotMouth> legend="Mouth" current={config.mouth} onSelect={(value) => update('mouth', value)} options={[{ value: 'smile', label: 'Soft smile' }, { value: 'flat', label: 'Poker face' }, { value: 'open', label: 'Open smile' }, { value: 'smirk', label: 'Smirk' }]} />
      <ChoiceGroup<MascotAntenna> legend="Antennae" current={config.antenna} onSelect={(value) => update('antenna', value)} options={[{ value: 'twin', label: 'Twin antennae' }, { value: 'single', label: 'Single antenna' }, { value: 'loops', label: 'Loops' }, { value: 'none', label: 'No antenna' }]} />
      <ChoiceGroup<MascotAccessory> legend="Accessory" current={config.accessory} onSelect={(value) => update('accessory', value)} options={[{ value: 'none', label: 'No accessory' }, { value: 'headphones', label: 'Headphones' }, { value: 'halo', label: 'Halo' }, { value: 'cap', label: 'Cap' }]} />
      <fieldset className="mascot-group"><legend>Palette</legend><div className="mascot-palettes">{(Object.keys(MASCOT_PALETTES) as MascotPalette[]).map((palette) => <button key={palette} type="button" aria-label={`Color ${palette}`} aria-pressed={config.palette === palette} style={{ '--swatch': MASCOT_PALETTES[palette].body } as CSSProperties} onClick={() => update('palette', palette)}><span />{config.palette === palette && <Check size={14} aria-hidden="true" />}</button>)}</div></fieldset>
      <ChoiceGroup<MascotBackdrop> legend="Backdrop" current={config.backdrop} onSelect={(value) => update('backdrop', value)} options={[{ value: 'orbit', label: 'Orbit backdrop' }, { value: 'grid', label: 'Grid backdrop' }, { value: 'waves', label: 'Wave backdrop' }]} />
    </div>
  )
}

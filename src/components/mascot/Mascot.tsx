import type { MascotConfig } from '../../domain/mascot'
import { MASCOT_PALETTES } from '../../domain/mascot'

interface Props { config: MascotConfig; decorative?: boolean; className?: string }

// Parts that reach past the body sit on the palette background, and every background is light,
// so they cannot use palette.ink or palette.accent: either can be as light as the background.
const OFF_BODY = '#141414'
const BACKDROP = '#6f6c66'

function Star({ x, y, color }: { x: number; y: number; color: string }) {
  return <path d={`M${x} ${y - 22}L${x + 6} ${y - 7}L${x + 22} ${y - 6}L${x + 10} ${y + 4}L${x + 14} ${y + 20}L${x} ${y + 11}L${x - 14} ${y + 20}L${x - 10} ${y + 4}L${x - 22} ${y - 6}L${x - 6} ${y - 7}Z`} fill={color} />
}

export function Mascot({ config, decorative = false, className = '' }: Props) {
  const palette = MASCOT_PALETTES[config.palette]
  // Glints and tongue lie on ink-filled shapes; where the accent equals the ink they would vanish.
  const detail = palette.accent === palette.ink ? OFF_BODY : palette.accent
  return (
    <svg
      className={`mascot ${className}`}
      viewBox="0 0 400 400"
      data-testid="mascot"
      data-body={config.body}
      data-eyes={config.eyes}
      data-accessory={config.accessory}
      data-palette={config.palette}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Your signal mascot'}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <rect width="400" height="400" rx="28" fill={palette.background} />
      <g className="mascot-backdrop" stroke={BACKDROP} opacity=".35" fill="none">
        {config.backdrop === 'orbit' && <><circle cx="200" cy="206" r="156" /><circle cx="200" cy="206" r="112" /><path d="M22 232C98 104 299 113 378 197" /></>}
        {config.backdrop === 'grid' && <path d="M0 80H400M0 160H400M0 240H400M0 320H400M80 0V400M160 0V400M240 0V400M320 0V400" />}
        {config.backdrop === 'waves' && <><path d="M-20 73C52 4 107 147 184 75S315 14 420 81" /><path d="M-20 319C52 250 107 393 184 321S315 260 420 327" /></>}
      </g>
      <g className="mascot-antenna" stroke={OFF_BODY} strokeWidth="8" strokeLinecap="round" fill="none">
        {config.antenna === 'twin' && <><path d="M164 116L135 52M236 116L265 52" /><circle cx="132" cy="45" r="11" fill={OFF_BODY} /><circle cx="268" cy="45" r="11" fill={OFF_BODY} /></>}
        {config.antenna === 'single' && <><path d="M200 112V51L224 35" /><circle cx="229" cy="32" r="12" fill={OFF_BODY} /></>}
        {config.antenna === 'loops' && <><path d="M165 112C113 83 114 33 151 34C175 34 178 62 163 71M235 112C287 83 286 33 249 34C225 34 222 62 237 71" /></>}
      </g>
      {config.accessory === 'halo' && <ellipse className="mascot-halo" cx="200" cy="91" rx="77" ry="18" stroke={OFF_BODY} strokeWidth="11" fill="none" />}
      {config.accessory === 'headphones' && <g className="mascot-headphones" fill={OFF_BODY}><path d="M91 213C91 103 309 103 309 213" stroke={OFF_BODY} strokeWidth="16" fill="none" /><rect x="67" y="185" width="40" height="93" rx="18" /><rect x="293" y="185" width="40" height="93" rx="18" /></g>}
      <g className="mascot-body" stroke={palette.ink} strokeWidth="7" strokeLinejoin="round">
        {config.body === 'bubble' && <path d="M89 138C111 105 153 96 207 101C275 107 315 145 311 217C307 282 260 319 198 316L133 349L143 300C102 278 77 245 80 199C81 174 83 153 89 138Z" fill={palette.body} />}
        {config.body === 'round' && <rect x="78" y="108" width="244" height="217" rx="102" fill={palette.body} />}
        {config.body === 'spiky' && <path d="M105 120L148 104L178 79L214 107L264 94L278 133L320 158L310 207L328 249L288 273L270 319L219 310L179 338L145 305L97 299L91 253L63 216L86 176L78 140Z" fill={palette.body} />}
      </g>
      {config.accessory === 'cap' && <path className="mascot-cap" d="M109 139C135 73 231 65 280 119L302 137L222 135L209 118L187 136Z" fill={palette.accent} stroke={OFF_BODY} strokeWidth="7" strokeLinejoin="round" />}
      <g className="mascot-eyes">
        {config.eyes === 'bright' && <><circle cx="146" cy="205" r="17" fill={palette.ink} /><circle cx="250" cy="205" r="17" fill={palette.ink} /><circle cx="152" cy="198" r="5" fill={detail} /><circle cx="256" cy="198" r="5" fill={detail} /></>}
        {config.eyes === 'sleepy' && <><path d="M121 205Q145 224 170 204M225 204Q249 224 274 203" fill="none" stroke={palette.ink} strokeWidth="9" strokeLinecap="round" /><path d="M132 185L125 176M265 184L273 175" stroke={palette.ink} strokeWidth="5" strokeLinecap="round" /></>}
        {config.eyes === 'star' && <><Star x={145} y={202} color={palette.ink} /><Star x={252} y={202} color={palette.ink} /></>}
        {config.eyes === 'wink' && <><circle cx="144" cy="203" r="17" fill={palette.ink} /><circle cx="150" cy="196" r="5" fill={detail} /><path d="M225 205Q248 222 274 199" fill="none" stroke={palette.ink} strokeWidth="9" strokeLinecap="round" /></>}
      </g>
      <g className="mascot-mouth" stroke={palette.ink} strokeWidth="8" strokeLinecap="round">
        {config.mouth === 'smile' && <path d="M159 255Q198 285 238 252" fill="none" />}
        {config.mouth === 'flat' && <path d="M165 264H233" />}
        {config.mouth === 'open' && <><ellipse cx="198" cy="261" rx="31" ry="25" fill={palette.ink} /><path d="M180 272Q198 259 216 273" stroke={detail} strokeWidth="7" /></>}
        {config.mouth === 'smirk' && <path d="M163 262Q199 273 235 247" fill="none" />}
      </g>
      <path d="M108 245L88 251M292 247L312 253" stroke={palette.ink} strokeWidth="7" strokeLinecap="round" opacity=".55" />
    </svg>
  )
}

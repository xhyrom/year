import { createElement, useState } from 'react'
import type { ReactNode } from 'react'
import { messageWord } from '../../../domain/format'

const number = new Intl.NumberFormat('en-GB')

export function messagesText(count: number): string {
  return count === 0 ? 'No messages' : `${number.format(count)} ${messageWord(count)}`
}

/** Position of the first largest value, or -1 when there is nothing to mark. */
export function peakIndex(values: number[]): number {
  return values.reduce((best, value, index) => value > 0 && (best < 0 || value > values[best]) ? index : best, -1)
}

/** The text alternative of a chart: what it shows and where it peaks. */
export function peakSummary(subject: string, peakName: string, names: string[], values: number[]): string {
  const peak = peakIndex(values)
  return peak < 0 ? `${subject}. No messages.` : `${subject}. ${peakName}: ${names[peak]} with ${messagesText(values[peak])}.`
}

/** Bar length in drawing units; any non-zero value stays visible. */
export function barLength(value: number, values: number[], full: number): number {
  return value > 0 ? Math.max(2, value / Math.max(...values) * full) : 0
}

/** Props for one data point, so that hover and keyboard focus show the same text. `x`, `y` anchor the tooltip. */
export type ChartPoint = (text: string, x: number, y: number) => {
  tabIndex: number
  role: 'img'
  'aria-label': string
  onFocus: () => void
  onBlur: () => void
  onPointerEnter: () => void
  onPointerLeave: () => void
}

interface Tip { text: string; x: number; y: number }

interface ChartFrameProps {
  className: string
  label: string
  width: number
  height: number
  children: (point: ChartPoint) => ReactNode
}

export function ChartFrame({ className, label, width, height, children }: ChartFrameProps) {
  // Kept apart so that the pointer leaving one point does not drop the tooltip of the focused one.
  const [focused, setFocused] = useState<Tip | null>(null)
  const [hovered, setHovered] = useState<Tip | null>(null)
  const tip = hovered ?? focused
  const point: ChartPoint = (text, x, y) => {
    const own = { text, x: x / width * 100, y: y / height * 100 }
    return {
      tabIndex: 0, role: 'img', 'aria-label': text,
      onFocus: () => setFocused(own), onBlur: () => setFocused(null),
      onPointerEnter: () => setHovered(own), onPointerLeave: () => setHovered(null),
    }
  }
  return createElement('div', { className: `chart ${className}` },
    createElement('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label }, children(point)),
    // Shifting by its own share of the width keeps the tooltip inside the chart at both edges.
    tip && createElement('div', { className: 'chart-tip tabular-nums', 'aria-hidden': true, style: { left: `${tip.x}%`, top: `${tip.y}%`, transform: `translate(-${tip.x}%, -100%)` } }, tip.text),
  )
}

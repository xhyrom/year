import { useEffect, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

interface Tip { text: string; x: number; y: number }

/** Props for one data point, so that hover and keyboard focus show the same text. `x`, `y` anchor the tooltip. */
export type ChartPoint = (text: string, x: number, y: number) => {
  tabIndex: number
  role: 'img'
  'aria-label': string
  onFocus: () => void
  onBlur: () => void
  onPointerEnter: () => void
  onPointerLeave: () => void
  onKeyDown?: (event: KeyboardEvent<SVGElement>) => void
}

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
  const shown = tip !== null

  // On the document, so that a tooltip opened by hovering can be dismissed too.
  useEffect(() => {
    if (!shown) return
    const dismiss = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setFocused(null)
      setHovered(null)
    }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [shown])

  const point: ChartPoint = (text, x, y) => {
    const own = { text, x: x / width * 100, y: y / height * 100 }
    return {
      tabIndex: 0, role: 'img', 'aria-label': text,
      onFocus: () => setFocused(own), onBlur: () => setFocused(null),
      onPointerEnter: () => setHovered(own), onPointerLeave: () => setHovered(null),
    }
  }

  return (
    <div className={`chart ${className}`}>
      {/* a group, not an image: the children of an image are presentational, and these points are focusable */}
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label}>{children(point)}</svg>
      {/* Shifting by its own share of the width keeps the tooltip inside the chart at both edges. */}
      {tip && <div className="chart-tip tabular-nums" aria-hidden="true" style={{ left: `${tip.x}%`, top: `${tip.y}%`, transform: `translate(-${tip.x}%, -100%)` }}>{tip.text}</div>}
    </div>
  )
}

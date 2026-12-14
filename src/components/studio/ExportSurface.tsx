import { forwardRef } from 'react'
import type { ReactNode } from 'react'
import type { CardFormat } from '../../domain/rewind'
import { CARD_DIMENSIONS } from '../../export/cardOptions'

interface Props { id: string; format: CardFormat; children: ReactNode }

export const ExportSurface = forwardRef<HTMLDivElement, Props>(function ExportSurface({ id, format, children }, ref) {
  const dimensions = CARD_DIMENSIONS[format]
  return <div ref={ref} className="export-surface" data-testid={id} aria-hidden="true" style={{ width: dimensions.width, height: dimensions.height }}>{children}</div>
})

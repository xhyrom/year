import { toBlob } from 'html-to-image'
import { CARD_DIMENSIONS } from './cardOptions'
import type { CardOptions } from './cardOptions'

export async function exportCardPng(element: HTMLElement, options: CardOptions): Promise<Blob> {
  const dimensions = CARD_DIMENSIONS[options.format]
  await document.fonts.ready
  const blob = await toBlob(element, {
    width: dimensions.width,
    height: dimensions.height,
    canvasWidth: dimensions.width,
    canvasHeight: dimensions.height,
    pixelRatio: 1,
    cacheBust: false,
  })
  if (!blob) throw new Error('The card could not be rendered. Try another design or restart your browser.')
  return blob
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

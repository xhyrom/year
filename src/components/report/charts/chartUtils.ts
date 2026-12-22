import { messageWord } from '../../../domain/format'

export const number = new Intl.NumberFormat('en-GB')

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

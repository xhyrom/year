import Papa from 'papaparse'
import type { TranscriptMessage } from './packageTypes'

export function parseMessagesCsv(text: string): TranscriptMessage[] {
  const result = Papa.parse<Record<string, string | undefined>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.replace(/^\uFEFF/, '').trim().toLowerCase(),
  })
  if (result.errors.length > 0) throw new Error(result.errors[0].message)

  return result.data.map((row, index) => ({
    id: String(row.id ?? index),
    timestamp: String(row.timestamp ?? ''),
    contents: String(row.contents ?? ''),
    attachments: String(row.attachments ?? '').trim().split(/\s+/).filter(Boolean),
  }))
}

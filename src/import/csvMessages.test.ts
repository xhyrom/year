import { describe, expect, it } from 'vitest'
import { parseMessagesCsv } from './csvMessages'

describe('parseMessagesCsv', () => {
  it('preserves quoted commas, escaped quotes and multiline Unicode message contents', () => {
    const csv = '\uFEFFID,Timestamp,Contents,Attachments\r\n1,2025-01-01T12:00:00Z,"Ahoj, ""svete"" 🔥\nDruhý riadok",\r\n'
    expect(parseMessagesCsv(csv)).toEqual([{ id: '1', timestamp: '2025-01-01T12:00:00Z', contents: 'Ahoj, "svete" 🔥\nDruhý riadok', attachments: [] }])
  })

  it('accepts lowercase headers and parses multiple attachment URLs', () => {
    const csv = 'id,timestamp,contents,attachments\n2,2025-01-01T12:00:00Z,Test,https://a.invalid/a.png https://a.invalid/b.png\n'
    expect(parseMessagesCsv(csv)[0]).toMatchObject({ id: '2', attachments: ['https://a.invalid/a.png', 'https://a.invalid/b.png'] })
  })

  it('rejects malformed CSV rather than shifting columns into timestamps or content', () => {
    expect(() => parseMessagesCsv('ID,Timestamp,Contents\n1,"2025-01-01T12:00:00Z')).toThrow()
  })
})

import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js'
import { beforeAll, describe, expect, it } from 'vitest'
import { exportCardsZip } from './zip'

beforeAll(() => {
  if (!Blob.prototype.arrayBuffer) {
    Object.defineProperty(Blob.prototype, 'arrayBuffer', { configurable: true, value: function (this: Blob) {
      return new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as ArrayBuffer)
        reader.onerror = () => reject(reader.error)
        reader.readAsArrayBuffer(this)
      })
    } })
  }
})

 describe('exportCardsZip', () => {
  it('packages every selected card under its safe deterministic filename', async () => {
    const zip = await exportCardsZip([{ name: 'rewind-2025-portrait-story.png', blob: new Blob(['first']) }, { name: 'rewind-2025-orbit-story.png', blob: new Blob(['second']) }])
    const reader = new ZipReader(new BlobReader(zip))
    const entries = await reader.getEntries()
    expect(entries.map((entry) => entry.filename)).toEqual(['rewind-2025-portrait-story.png', 'rewind-2025-orbit-story.png'])
    const first = entries[0]
    if (first.directory) throw new Error('Očakávaný PNG je nečakane adresár')
    expect(await first.getData!(new TextWriter())).toBe('first')
    await reader.close()
  })
})

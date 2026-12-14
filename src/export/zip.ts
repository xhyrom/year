import { BlobReader, BlobWriter, ZipWriter } from '@zip.js/zip.js'

export async function exportCardsZip(records: Array<{ name: string; blob: Blob }>): Promise<Blob> {
  const writer = new ZipWriter(new BlobWriter('application/zip'))
  for (const record of records) await writer.add(record.name, new BlobReader(record.blob))
  return writer.close()
}

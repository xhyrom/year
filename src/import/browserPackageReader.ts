import { BlobReader, TextWriter, Uint8ArrayWriter, ZipReader } from '@zip.js/zip.js'
import type { AnalysisResult } from '../domain/rewind'
import { parsePackage } from './parsePackage'
import { PackageError } from './packageTypes'
import type { PackageEntry, ProgressCallback } from './packageTypes'

export async function readDiscordPackage(file: Blob, onProgress?: ProgressCallback): Promise<AnalysisResult> {
  let reader: ZipReader<BlobReader> | undefined
  try {
    reader = new ZipReader(new BlobReader(file))
    const zipEntries = await reader.getEntries()
    const entries: PackageEntry[] = zipEntries.filter((entry) => !entry.directory).map((entry) => ({
      path: entry.filename,
      text: async () => {
        if (!entry.getData) throw new PackageError('INVALID_ZIP')
        return entry.getData(new TextWriter())
      },
      bytes: async () => {
        if (!entry.getData) throw new PackageError('INVALID_ZIP')
        return entry.getData(new Uint8ArrayWriter())
      },
    }))
    return await parsePackage(entries, onProgress)
  } catch (error) {
    if (error instanceof PackageError) throw error
    throw new PackageError('INVALID_ZIP')
  } finally {
    await reader?.close()
  }
}

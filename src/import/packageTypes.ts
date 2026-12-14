import type { RewindMessage } from '../domain/rewind'

export interface PackageEntry {
  path: string
  text(): Promise<string>
  bytes(): Promise<Uint8Array>
}

export type TranscriptMessage = Omit<RewindMessage, 'channelId'>

export interface ImportProgress {
  stage: 'metadata' | 'messages' | 'summary'
  current: number
  total: number
}

export type ProgressCallback = (progress: ImportProgress) => void

export class PackageError extends Error {
  constructor(public readonly code: 'INVALID_PACKAGE' | 'EMPTY_PACKAGE' | 'INVALID_ZIP') {
    super(code)
    this.name = 'PackageError'
  }
}

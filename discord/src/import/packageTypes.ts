import type { RewindMessage } from '../domain/rewind'

export interface PackageEntry {
  path: string
  size?: number
  stream?(onText: (chunk: string) => void): Promise<void>
  text(): Promise<string>
  bytes(): Promise<Uint8Array>
}

export type TranscriptMessage = Omit<RewindMessage, 'channelId'>

export interface ImportProgress {
  stage: 'metadata' | 'messages' | 'activity' | 'summary'
  current: number
  total: number
  /** Whether the package holds an activity log; unknown until its file list has been read. */
  hasActivity?: boolean
}

export type ProgressCallback = (progress: ImportProgress) => void

export class PackageError extends Error {
  constructor(public readonly code: 'INVALID_PACKAGE' | 'EMPTY_PACKAGE' | 'INVALID_ZIP') {
    super(code)
    this.name = 'PackageError'
  }
}

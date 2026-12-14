import type { AnalysisResult } from '../domain/rewind'
import { PackageError } from './packageTypes'
import type { ImportProgress, ProgressCallback } from './packageTypes'

type WorkerResponse =
  | { type: 'progress'; progress: ImportProgress }
  | { type: 'result'; result: AnalysisResult }
  | { type: 'error'; code: string }

export function analyzeDiscordZip(file: File, signal: AbortSignal, onProgress: ProgressCallback): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Import cancelled.', 'AbortError'))
      return
    }
    const worker = new Worker(new URL('../workers/package.worker.ts', import.meta.url), { type: 'module' })
    const cleanup = () => {
      signal.removeEventListener('abort', abort)
      worker.terminate()
    }
    const abort = () => {
      cleanup()
      reject(new DOMException('Import cancelled.', 'AbortError'))
    }
    signal.addEventListener('abort', abort, { once: true })
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.type === 'progress') {
        onProgress(event.data.progress)
      } else if (event.data.type === 'result') {
        cleanup()
        resolve(event.data.result)
      } else if (event.data.type === 'error') {
        cleanup()
        const errorCode = event.data.code
        const codes = ['INVALID_PACKAGE', 'EMPTY_PACKAGE', 'INVALID_ZIP'] as const
        const code = codes.find((item) => item === errorCode) ?? 'INVALID_ZIP'
        reject(new PackageError(code))
      }
    }
    worker.onerror = () => {
      cleanup()
      reject(new PackageError('INVALID_ZIP'))
    }
    worker.postMessage({ file })
  })
}

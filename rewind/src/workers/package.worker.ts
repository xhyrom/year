/// <reference lib="webworker" />
import { readDiscordPackage } from '../import/browserPackageReader'

const worker = self as DedicatedWorkerGlobalScope

worker.onmessage = async (event: MessageEvent<{ file: File }>) => {
  try {
    const result = await readDiscordPackage(event.data.file, (progress) => worker.postMessage({ type: 'progress', progress }))
    worker.postMessage({ type: 'result', result })
  } catch (error) {
    const code = error instanceof Error ? error.message : 'INVALID_ZIP'
    worker.postMessage({ type: 'error', code })
  }
}

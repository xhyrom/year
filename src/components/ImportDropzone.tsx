import { FileArchive, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { Keycap } from './retro/Keycap'

interface Props { onFile: (file: File) => void }

export function ImportDropzone({ onFile }: Props) {
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const acceptFile = (file?: File) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setError('Choose a ZIP file from your official Discord Data Package.')
      return
    }
    setError(null)
    onFile(file)
  }

  const change = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFile(event.target.files?.[0])
    event.target.value = ''
  }

  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    acceptFile(event.dataTransfer.files[0])
  }

  return (
    <div className="import-block">
      <div
        className={`dropzone${dragging ? ' is-dragging' : ''}`}
        data-testid="dropzone"
        onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
      >
        <input ref={inputRef} className="visually-hidden" aria-label="Discord Data Package" type="file" accept=".zip,application/zip,application/x-zip-compressed" onChange={change} />
        <FileArchive aria-hidden="true" size={25} strokeWidth={1.7} />
        <div className="dropzone-copy">
          <strong>Drop your Discord export here</strong>
          <span>Your ZIP never leaves this device</span>
        </div>
        <Keycap primary onClick={() => inputRef.current?.click()}>
          <Upload aria-hidden="true" size={17} /> Choose ZIP
        </Keycap>
      </div>
      {error && <p className="inline-error" role="alert">{error}</p>}
    </div>
  )
}

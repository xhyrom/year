import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ImportDropzone } from './ImportDropzone'

const zip = () => new File(['zip'], 'package.zip', { type: 'application/zip' })

 describe('ImportDropzone', () => {
  it('accepts a ZIP from the native file picker', async () => {
    const onFile = vi.fn()
    render(<ImportDropzone onFile={onFile} />)
    await userEvent.upload(screen.getByLabelText('Discord Data Package'), zip())
    expect(onFile).toHaveBeenCalledOnce()
    expect(onFile.mock.calls[0][0].name).toBe('package.zip')
  })

  it('accepts a dropped ZIP and exposes it to the import flow', () => {
    const onFile = vi.fn()
    render(<ImportDropzone onFile={onFile} />)
    fireEvent.drop(screen.getByTestId('dropzone'), { dataTransfer: { files: [zip()] } })
    expect(onFile).toHaveBeenCalledOnce()
  })

  it('rejects non-ZIP files with an actionable Slovak error', async () => {
    const onFile = vi.fn()
    render(<ImportDropzone onFile={onFile} />)
    await userEvent.upload(screen.getByLabelText('Discord Data Package'), new File(['text'], 'notes.txt', { type: 'text/plain' }), { applyAccept: false })
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a ZIP file')
    expect(onFile).not.toHaveBeenCalled()
  })
})

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { analyzeDiscordZip } from './import/importClient'

vi.mock('./import/importClient', () => ({ analyzeDiscordZip: vi.fn() }))

beforeEach(() => {
  vi.mocked(analyzeDiscordZip).mockReset()
})

describe('App import and demo flow', () => {
  it('opens populated demo stats and updates totals after changing the year', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Launch demo/i }))
    expect(screen.getByRole('region', { name: 'Discord Rewind' })).toHaveTextContent('1,426')
    await user.selectOptions(screen.getByLabelText('Choose year'), '2024')
    expect(screen.getByRole('region', { name: 'Discord Rewind' })).toHaveTextContent('842')
  })

  it('translates malformed package failures into an actionable retry message', async () => {
    let rejectImport!: (reason?: unknown) => void
    vi.mocked(analyzeDiscordZip).mockImplementation((_file, signal) => new Promise<never>((_resolve, reject) => {
      rejectImport = reject
      signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')))
    }))
    render(<App />)
    fireEvent.change(screen.getByLabelText('Discord Data Package'), { target: { files: [new File(['bad'], 'broken.zip', { type: 'application/zip' })] } })
    rejectImport(new Error('INVALID_ZIP'))
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be read')
    expect(screen.getByRole('button', { name: 'Choose ZIP' })).toBeEnabled()
  })

  it('cancels an in-flight import and returns to the landing view', async () => {
    const user = userEvent.setup()
    vi.mocked(analyzeDiscordZip).mockImplementation((_file, signal) => new Promise<never>((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')))
    }))
    render(<App />)
    fireEvent.change(screen.getByLabelText('Discord Data Package'), { target: { files: [new File(['zip'], 'package.zip', { type: 'application/zip' })] } })
    await user.click(await screen.findByRole('button', { name: 'Cancel import' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: /Your year/i })).toBeVisible())
  })

  it('presents the landing and demo entry entirely in English', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Your year. Your signal.' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Choose ZIP' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Launch demo' }))
    expect(screen.getByRole('heading', { name: 'Your 2025 is on the air.' })).toBeVisible()
  })

  it('starts the private screen, the studio and the report at the top of the page', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Launch demo' }))
    for (const name of ['What Discord knows', 'Back to recap', 'Open Card Studio']) {
      document.documentElement.scrollTop = 900
      await user.click(screen.getByRole('button', { name }))
      expect(document.documentElement.scrollTop).toBe(0)
    }
  })

  it('goes back to the top when another year is chosen', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Launch demo' }))
    document.documentElement.scrollTop = 900
    await user.selectOptions(screen.getByLabelText('Choose year'), '2024')
    expect(document.documentElement.scrollTop).toBe(0)
  })

  it('does not restore demo or imported aggregates after a fresh mount', async () => {
    const user = userEvent.setup()
    const first = render(<App />)
    await user.click(screen.getByRole('button', { name: /Launch demo/i }))
    first.unmount()
    render(<App />)
    expect(screen.queryByRole('region', { name: 'Discord Rewind' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Your year/i })).toBeVisible()
  })
})

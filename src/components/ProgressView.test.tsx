import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProgressView } from './ProgressView'

describe('ProgressView', () => {
  it('names every stage, marks the current one and fills the bar', () => {
    render(<ProgressView progress={{ stage: 'messages', current: 3, total: 12, hasActivity: true }} onCancel={vi.fn()} />)
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Profile', 'Messages', 'Activity', 'Report'])
    expect(screen.getAllByRole('listitem').filter((item) => item.hasAttribute('aria-current'))).toEqual([screen.getByText('Messages').closest('li')])
    expect(screen.getByRole('status')).toHaveTextContent('3/12')
    expect(screen.getByRole('progressbar', { name: 'Import progress' })).toHaveAttribute('aria-valuenow', '25')
  })

  it('leaves the activity stage out when the package has no activity', () => {
    render(<ProgressView progress={{ stage: 'summary', current: 1, total: 1, hasActivity: false }} onCancel={vi.fn()} />)
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Profile', 'Messages', 'Report'])
    expect(screen.getByText('Report')).toHaveAttribute('aria-current', 'step')
  })

  it('cancels from a keycap button', async () => {
    const onCancel = vi.fn()
    render(<ProgressView progress={{ stage: 'metadata', current: 0, total: 0 }} onCancel={onCancel} />)
    const cancel = screen.getByRole('button', { name: 'Cancel import' })
    expect(cancel).toHaveClass('keycap')
    await userEvent.click(cancel)
    expect(onCancel).toHaveBeenCalledOnce()
  })
})

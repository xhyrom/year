import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { defaultMascotFor } from '../../domain/mascot'
import type { MascotConfig } from '../../domain/mascot'
import { Mascot } from './Mascot'
import { MascotEditor } from './MascotEditor'

function Harness() {
  const [config, setConfig] = useState<MascotConfig>(defaultMascotFor('balanced-echo', 'editor'))
  return <><Mascot config={config} /><MascotEditor config={config} onChange={setConfig} /></>
}

 describe('Mascot editor', () => {
  it('updates facial features, body, accessory and palette through accessible controls', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const mascot = () => screen.getByTestId('mascot')
    await user.click(screen.getByRole('button', { name: 'Star eyes' }))
    expect(mascot()).toHaveAttribute('data-eyes', 'star')
    await user.click(screen.getByRole('button', { name: 'Sharp signal' }))
    expect(mascot()).toHaveAttribute('data-body', 'spiky')
    await user.click(screen.getByRole('button', { name: 'Headphones' }))
    expect(mascot()).toHaveAttribute('data-accessory', 'headphones')
    await user.click(screen.getByRole('button', { name: 'Color coral' }))
    expect(mascot()).toHaveAttribute('data-palette', 'coral')
    expect(screen.getByRole('button', { name: 'Star eyes' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('offers antenna, mouth and backdrop controls with current state', () => {
    render(<Harness />)
    for (const name of ['No antenna', 'Open smile', 'Grid backdrop']) {
      expect(screen.getByRole('button', { name })).toBeEnabled()
    }
  })
})

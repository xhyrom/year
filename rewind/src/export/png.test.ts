import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toBlob } from 'html-to-image'
import { defaultMascotFor } from '../domain/mascot'
import { exportCardPng } from './png'

vi.mock('html-to-image', () => ({ toBlob: vi.fn() }))

const options = { template: 'portrait', format: 'story', palette: 'paper', showNames: false, avatar: defaultMascotFor('night-owl', 'export') } as const

beforeEach(() => {
  vi.mocked(toBlob).mockReset()
  Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true })
})

 describe('exportCardPng', () => {
  it('renders a blob at the exact target canvas dimensions after local fonts are ready', async () => {
    const blob = new Blob(['png'])
    vi.mocked(toBlob).mockResolvedValue(blob)
    const element = document.createElement('div')
    await expect(exportCardPng(element, options)).resolves.toBe(blob)
    expect(toBlob).toHaveBeenCalledWith(element, expect.objectContaining({ width: 1080, height: 1920, canvasWidth: 1080, canvasHeight: 1920, pixelRatio: 1 }))
  })

  it.each([
    ['portrait', 'story', 1080, 1920], ['portrait', 'portrait', 1080, 1350], ['portrait', 'square', 1080, 1080],
    ['on-air', 'story', 1080, 1920], ['on-air', 'portrait', 1080, 1350], ['on-air', 'square', 1080, 1080],
    ['crew', 'story', 1080, 1920], ['crew', 'portrait', 1080, 1350], ['crew', 'square', 1080, 1080],
  ] as const)('renders the %s card as %s at exactly %i × %i', async (template, format, width, height) => {
    vi.mocked(toBlob).mockResolvedValue(new Blob(['png']))
    const element = document.createElement('div')
    await exportCardPng(element, { ...options, template, format })
    expect(toBlob).toHaveBeenCalledWith(element, expect.objectContaining({ width, height, canvasWidth: width, canvasHeight: height, pixelRatio: 1 }))
  })

  it('surfaces an empty renderer result as an actionable failure', async () => {
    vi.mocked(toBlob).mockResolvedValue(null)
    await expect(exportCardPng(document.createElement('div'), options)).rejects.toThrow('could not be rendered')
  })
})

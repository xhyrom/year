import { describe, expect, it } from 'vitest'
import { createLineSplitter } from './lineStream'

describe('createLineSplitter', () => {
  it('joins lines split across chunks and handles CRLF', () => {
    const lines: string[] = []
    const splitter = createLineSplitter((line) => lines.push(line))
    for (const chunk of ['{"a":', '1}\n{"b"', ':2}\r\n', '{"c":3}']) splitter.push(chunk)
    splitter.end()
    expect(lines).toEqual(['{"a":1}', '{"b":2}', '{"c":3}'])
  })

  it('ignores empty lines and flushes the tail on end', () => {
    const lines: string[] = []
    const splitter = createLineSplitter((line) => lines.push(line))
    splitter.push('\n\nx\n\r\ny')
    expect(lines).toEqual(['x'])
    splitter.end()
    expect(lines).toEqual(['x', 'y'])
  })
})

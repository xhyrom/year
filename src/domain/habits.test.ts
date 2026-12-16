import { describe, expect, it } from 'vitest'
import { messageSignals } from './habits'

describe('messageSignals', () => {
  it('detects questions', () => {
    expect(messageSignals('Really?').question).toBe(true)
    expect(messageSignals('Really.').question).toBe(false)
  })

  it('detects laughter on word boundaries', () => {
    for (const text of ['hahaha', 'XD', 'lmaooo', 'that 😂']) expect(messageSignals(text).laugh, text).toBe(true)
    for (const text of ['shah', 'lollipop']) expect(messageSignals(text).laugh, text).toBe(false)
  })

  it('detects shouting after stripping mentions', () => {
    expect(messageSignals('WHAT ARE YOU DOING').caps).toBe(true)
    expect(messageSignals('OK').caps).toBe(false)
    expect(messageSignals('<@123> HELLO THERE').caps).toBe(true)
    expect(messageSignals('Hello THERE').caps).toBe(false)
  })

  it('extracts link domains and gifs', () => {
    expect(messageSignals('see https://www.youtube.com/watch?v=1 and https://youtu.be/x').links.map((link) => link.domain))
      .toEqual(['youtube.com', 'youtube.com'])
    expect(messageSignals('https://tenor.com/view/x').links[0].gif).toBe(true)
    expect(messageSignals('https://cdn.example.com/a.gif').links[0].gif).toBe(true)
    expect(messageSignals('https://example.com/a.png').links[0].gif).toBe(false)
  })

  it('trims trailing sentence punctuation from domains, YouTube links and GIFs', () => {
    expect(messageSignals('See https://www.example.com., then https://youtu.be.').links.map((link) => link.domain))
      .toEqual(['example.com', 'youtube.com'])
    expect(messageSignals('(https://cdn.example.com/a.gif)').links[0].gif).toBe(true)
    expect(messageSignals('https://cdn.example.com/a.gif?download=1').links[0].gif).toBe(true)
  })

  it('extracts mentions and everyone pings', () => {
    const signals = messageSignals('<@123> <@!456> @everyone @here')
    expect(signals.mentions).toEqual(['123', '456'])
    expect(signals.everyone).toBe(2)
  })
})

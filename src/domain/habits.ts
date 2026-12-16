const LAUGH_PATTERN = /(?:^|[^\p{L}])(?:a?ha(?:ha)+|he(?:he)+|xd+|lol+|lmao+|rofl|kek)(?=$|[^\p{L}])/iu
const LAUGH_EMOJI_PATTERN = /😂|🤣/u
const URL_PATTERN = /https?:\/\/[^\s<>]+/gi
const MENTION_PATTERN = /<@!?(\d+)>/g
const EVERYONE_PATTERN = /@(?:everyone|here)\b/g
const MARKUP_PATTERN = /<@[!&]?\d+>|<#\d+>|<a?:[A-Za-z0-9_]+:\d+>/g

export interface MessageSignals {
  question: boolean
  laugh: boolean
  caps: boolean
  links: { domain: string; gif: boolean }[]
  mentions: string[]
  everyone: number
}

function parseLink(raw: string): { domain: string; gif: boolean } | null {
  try {
    const url = new URL(raw.replace(/[.,!?)\];:'"‘’“”]+$/g, ''))
    let host = url.hostname.toLowerCase().replace(/^www\./, '')
    if (host === 'youtu.be') host = 'youtube.com'
    const gif = host.endsWith('tenor.com') || host.endsWith('giphy.com') || url.pathname.toLowerCase().endsWith('.gif')
    return { domain: host, gif }
  } catch {
    return null
  }
}

export function messageSignals(contents: string): MessageSignals {
  const links = (contents.match(URL_PATTERN) ?? []).map(parseLink).filter((link): link is { domain: string; gif: boolean } => link !== null)
  const letters = contents.replace(URL_PATTERN, ' ').replace(MARKUP_PATTERN, ' ').match(/\p{L}/gu) ?? []
  const caps = letters.length >= 5 && letters.every((letter) => letter === letter.toUpperCase() && letter !== letter.toLowerCase())
  return {
    question: contents.includes('?'),
    laugh: LAUGH_PATTERN.test(contents) || LAUGH_EMOJI_PATTERN.test(contents),
    caps,
    links,
    mentions: [...contents.matchAll(MENTION_PATTERN)].map((match) => match[1]),
    everyone: contents.match(EVERYONE_PATTERN)?.length ?? 0,
  }
}

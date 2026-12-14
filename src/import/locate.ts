export interface PackageLayout {
  user?: string
  avatar?: string
  payments?: string
  messagesIndex?: string
  channels: Map<string, { channel?: string; transcript?: string }>
  guilds: string[]
  serversIndex?: string
  activity: { stream: 'analytics' | 'reporting' | null; shards: string[]; ignoredFolders: string[] }
}

const CHANNEL_FOLDER = /^c?(\d+)$/i
const GUILD_FOLDER = /^\d{16,32}$/
const SHARD = /^events-\d{4}-\d{5}-of-\d{5}\.json$/i
const AVATAR = /^avatar\.(?:png|jpe?g|gif|webp)$/i
const TRANSCRIPT = /^messages\.(?:json|csv)$/i

const byName = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

export function locatePackage(paths: string[]): PackageLayout {
  const parsed = paths.map((path) => {
    const segments = path.replace(/\\/g, '/').split('/').filter(Boolean)
    const file = segments.pop() ?? ''
    return { path, folders: segments, file, lowerFile: file.toLowerCase() }
  })
  const folderKey = (folders: string[]): string => folders.join('/').toLowerCase()
  const parentOf = (folders: string[]): string => folderKey(folders.slice(0, -1))

  const layout: PackageLayout = {
    channels: new Map(),
    guilds: [],
    activity: { stream: null, shards: [], ignoredFolders: [] },
  }

  // Profile: the shallowest user.json (at most two folders deep).
  const user = parsed
    .filter((item) => item.lowerFile === 'user.json' && item.folders.length <= 2)
    .sort((a, b) => a.folders.length - b.folders.length)[0]
  let userFolder: string | undefined
  if (user) {
    layout.user = user.path
    userFolder = folderKey(user.folders)
    layout.avatar = parsed.find((item) => AVATAR.test(item.file) && folderKey(item.folders) === userFolder)?.path
    layout.payments = parsed.find((item) => item.lowerFile === 'payments.json'
      && folderKey(item.folders) === `${userFolder ? `${userFolder}/` : ''}user_data_exports/discord_billing`)?.path
  }

  // Channels and the messages index.
  const channelParents = new Set<string>()
  for (const item of parsed) {
    const folder = item.folders[item.folders.length - 1]
    const match = folder?.match(CHANNEL_FOLDER)
    if (!match) continue
    const isChannel = item.lowerFile === 'channel.json'
    const isTranscript = TRANSCRIPT.test(item.file)
    if (!isChannel && !isTranscript) continue
    channelParents.add(parentOf(item.folders))
    const slot = layout.channels.get(match[1]) ?? {}
    if (isChannel) slot.channel = item.path
    else if (!slot.transcript || item.lowerFile.endsWith('.json')) slot.transcript = item.path
    layout.channels.set(match[1], slot)
  }
  layout.messagesIndex = parsed.find((item) => item.lowerFile === 'index.json' && channelParents.has(folderKey(item.folders)))?.path

  // Guilds and the servers index.
  const guildParents = new Set<string>()
  for (const item of parsed) {
    if (item.lowerFile !== 'guild.json' || !GUILD_FOLDER.test(item.folders[item.folders.length - 1] ?? '')) continue
    layout.guilds.push(item.path)
    guildParents.add(parentOf(item.folders))
  }
  layout.serversIndex = parsed.find((item) => item.lowerFile === 'index.json' && guildParents.has(folderKey(item.folders)))?.path

  // Activity shards, grouped by their parent folder name.
  const groups = new Map<string, string[]>()
  const ignored = new Set<string>()
  for (const item of parsed) {
    if (!SHARD.test(item.file) || item.folders.length === 0) continue
    const name = item.folders[item.folders.length - 1]
    const key = name.toLowerCase()
    if (key === 'analytics' || key === 'reporting') groups.set(key, [...(groups.get(key) ?? []), item.path])
    else ignored.add(name)
  }
  const stream = groups.has('analytics') ? 'analytics' : groups.has('reporting') ? 'reporting' : null
  layout.activity = {
    stream,
    shards: stream ? [...groups.get(stream)!].sort((a, b) => byName(a.split(/[\\/]/).pop()!, b.split(/[\\/]/).pop()!)) : [],
    ignoredFolders: [...ignored].sort(byName),
  }
  return layout
}

export function parseJsonText(text: string): unknown {
  return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)
}

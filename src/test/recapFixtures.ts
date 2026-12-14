import type { ActivityStats } from '../domain/rewind'

export const fixtureActivity: ActivityStats = {
  voice: { minutes: 7690, days: 54, longest: { minutes: 204, date: '2025-03-12' }, nightShare: 0.41, topPlaces: [{ id: 'v1', label: 'Weekend Crew', count: 3000, kind: 'group' }, { id: 'v2', label: '#lounge', count: 1200, kind: 'guild', guildName: 'Night Radio' }] },
  app: { opens: 2311, busiestOpenHour: 21, sessionMinutes: 19000, devices: { desktop: 12000, mobile: 6500, other: 500 } },
  reactions: { count: 912, top: [{ value: '🔥', label: '🔥', count: 300, custom: false }, { value: '👀', label: '👀', count: 120, custom: false }] },
  community: { serversJoined: 3, slashCommands: 41, messagesEdited: null, serversNow: 17 },
}

export const emptyActivity: ActivityStats = {
  voice: null,
  app: { opens: null, busiestOpenHour: null, sessionMinutes: null, devices: null },
  reactions: null,
  community: { serversJoined: null, slashCommands: null, messagesEdited: null, serversNow: null },
}

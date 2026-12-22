import type { ActivityStats, PeopleStats } from '../domain/rewind'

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

export const noPeople: PeopleStats = { sidekick: null, crews: [], split: { servers: 0, dms: 0, groups: 0 }, voiceSplit: null }

/** A sidekick known only from calls: no messages, no mentions. */
export const voiceOnlyPeople: PeopleStats = {
  sidekick: { id: 'mima-id', label: 'Mima', score: 180, dmMessages: 0, dmVoiceMinutes: 180, mentions: 0, groupMessages: 0, groupVoiceMinutes: null },
  crews: [],
  split: { servers: 0, dms: 0, groups: 0 },
  voiceSplit: { servers: 0, dms: 1, groups: 0 },
}

/** People with distinctive real names, to prove Card Studio hides every one of them. */
export const distinctivePeople: PeopleStats = {
  sidekick: { id: 'zeph-id', label: 'Zephyrine', score: 400, dmMessages: 120, dmVoiceMinutes: 300, mentions: 9, groupMessages: 40, groupVoiceMinutes: null },
  crews: [
    { id: 'crew-real-a', label: 'Lantern Club', members: ['Zephyrine', 'Quillon', 'Ottoline'], messages: 210, share: 0.2, voiceMinutes: 95, topMention: 'Ottoline', busiestHour: 22 },
    { id: 'crew-real-b', label: 'Moth Parade', members: ['Bartholomew'], messages: 20, share: 0.02, voiceMinutes: null, topMention: null, busiestHour: null },
  ],
  split: { servers: 0.5, dms: 0.3, groups: 0.2 },
  voiceSplit: null,
}

/** Every real name the distinctive fixtures carry (people, voice places, moment places, profile). */
export const distinctiveNames = ['Zephyrine', 'Lantern Club', 'Quillon', 'Ottoline', 'Moth Parade', 'Bartholomew', 'Weekend Crew', '#lounge', 'Night Radio', '#night-radio', '#side-quests', 'Night FM', 'Side Quest', 'Alex', 'signal_seeker']

/** Names of 40 characters and more: with spaces, and as one unbroken word. */
export const longNames = {
  profile: 'Maximiliana Featherstonehaugh-Cholmondeley III',
  server: 'The Extraordinarily Long Winded Midnight Radio Society',
  unbroken: 'super_extremely_long_unbroken_channel_name_without_breaks',
  sidekick: 'Bartholomew Montgomery-Fitzwilliam of Wolverhampton',
  crew: 'Wednesday Evening Board Games and Complaints Committee',
  member: 'Wilhelmina Vandersloot-Abernathy the Second',
}

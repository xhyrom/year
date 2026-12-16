import type { ChannelMeta, ConversationSplit, CrewStats, PeopleStats, PersonScore } from './rewind'

export interface PeopleInput {
  channels: Map<string, ChannelMeta>
  personNames: Map<string, string>
  messagesByChannel: Map<string, number>
  mentionsByUser: Map<string, number>
  groupMentions: Map<string, Map<string, number>>
  groupHourly: Map<string, number[]>
  voiceMinutesByChannel: Map<string, number> | null
  messageCount: number
  split: ConversationSplit
  voiceSplit: ConversationSplit | null
}

const DM_LABEL = /^Direct Message with (.+?)(?:#\d+)?$/

export function dmNameFromIndex(label: string): string | null {
  const name = DM_LABEL.exec(label.trim())?.[1]?.trim()
  return name || null
}

interface Draft {
  dmMessages: number
  dmVoice: number
  groupMessages: number
  groupVoice: number
  groupShare: number
}

export function buildPeople(input: PeopleInput): PeopleStats {
  const { channels, personNames, messagesByChannel, voiceMinutesByChannel } = input
  const voiceOf = (channelId: string) => voiceMinutesByChannel?.get(channelId) ?? 0
  const drafts = new Map<string, Draft>()
  const draftFor = (id: string): Draft => {
    let draft = drafts.get(id)
    if (!draft) {
      draft = { dmMessages: 0, dmVoice: 0, groupMessages: 0, groupVoice: 0, groupShare: 0 }
      drafts.set(id, draft)
    }
    return draft
  }

  for (const [channelId, channel] of channels) {
    const messages = messagesByChannel.get(channelId) ?? 0
    const voice = voiceOf(channelId)
    if (channel.type === 'dm' && channel.recipients.length === 1) {
      const draft = draftFor(channel.recipients[0])
      draft.dmMessages += messages
      draft.dmVoice += voice
    } else if (channel.type === 'group') {
      const others = Math.max(1, channel.recipients.length)
      for (const member of channel.recipients) {
        const draft = draftFor(member)
        draft.groupMessages += messages
        draft.groupVoice += voice
        draft.groupShare += (messages + voice) / others
      }
    }
  }
  for (const id of input.mentionsByUser.keys()) draftFor(id)

  const scored: PersonScore[] = [...drafts].map(([id, draft]) => {
    const mentions = input.mentionsByUser.get(id) ?? 0
    return {
      id,
      label: personNames.get(id) ?? 'Unnamed contact',
      score: draft.dmMessages + draft.dmVoice + 3 * mentions + draft.groupShare,
      dmMessages: draft.dmMessages,
      dmVoiceMinutes: voiceMinutesByChannel ? draft.dmVoice : null,
      mentions,
      groupMessages: draft.groupMessages,
      groupVoiceMinutes: voiceMinutesByChannel ? draft.groupVoice : null,
    }
  })
  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
  const sidekick = scored[0] && scored[0].score > 0 ? scored[0] : null

  const crews: CrewStats[] = []
  for (const [channelId, channel] of channels) {
    if (channel.type !== 'group') continue
    const messages = messagesByChannel.get(channelId) ?? 0
    if (messages + voiceOf(channelId) <= 0) continue
    const members = channel.recipients.map((id, index) => personNames.get(id) ?? `Member ${index + 1}`)
    const mentions = [...(input.groupMentions.get(channelId) ?? [])].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    const hours = input.groupHourly.get(channelId)
    const busiest = hours?.reduce((best, count, hour) => count > hours[best] ? hour : best, 0)
    crews.push({
      id: channelId,
      label: channel.name || members.join(', ') || 'Group chat',
      members,
      messages,
      share: input.messageCount ? messages / input.messageCount : 0,
      voiceMinutes: voiceMinutesByChannel ? voiceOf(channelId) : null,
      topMention: mentions ? personNames.get(mentions[0]) ?? `Member ${channel.recipients.indexOf(mentions[0]) + 1 || 1}` : null,
      busiestHour: hours && busiest !== undefined && hours[busiest] > 0 ? busiest : null,
    })
  }
  crews.sort((a, b) => b.messages + (b.voiceMinutes ?? 0) - (a.messages + (a.voiceMinutes ?? 0)) || a.id.localeCompare(b.id))

  return { sidekick, crews: crews.slice(0, 3), split: input.split, voiceSplit: input.voiceSplit }
}

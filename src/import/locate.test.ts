import { describe, expect, it } from 'vitest'
import { locatePackage, parseJsonText } from './locate'

const root = 'Discord Data'
const guild = '999999999999999999'

describe('locatePackage', () => {
  it('finds a Spanish wrapped package', () => {
    const layout = locatePackage([
      `${root}/Cuenta/user.json`,
      `${root}/Cuenta/avatar.png`,
      `${root}/Mensajes/index.json`,
      `${root}/Mensajes/c123/channel.json`,
      `${root}/Mensajes/c123/messages.json`,
      `${root}/Servidores/index.json`,
      `${root}/Servidores/${guild}/guild.json`,
      `${root}/Actividad/analytics/events-2025-00001-of-00002.json`,
      `${root}/Actividad/analytics/events-2025-00000-of-00002.json`,
      `${root}/Actividad/reporting/events-2025-00000-of-00001.json`,
      `${root}/Actividad/modeling/events-2025-00000-of-00001.json`,
    ])
    expect(layout.user).toBe(`${root}/Cuenta/user.json`)
    expect(layout.avatar).toBe(`${root}/Cuenta/avatar.png`)
    expect(layout.messagesIndex).toBe(`${root}/Mensajes/index.json`)
    expect(layout.channels.get('123')).toEqual({
      channel: `${root}/Mensajes/c123/channel.json`,
      transcript: `${root}/Mensajes/c123/messages.json`,
    })
    expect(layout.serversIndex).toBe(`${root}/Servidores/index.json`)
    expect(layout.guilds).toEqual([`${root}/Servidores/${guild}/guild.json`])
    expect(layout.activity.stream).toBe('analytics')
    expect(layout.activity.shards).toEqual([
      `${root}/Actividad/analytics/events-2025-00000-of-00002.json`,
      `${root}/Actividad/analytics/events-2025-00001-of-00002.json`,
    ])
    expect(layout.activity.ignoredFolders).toEqual(['modeling'])
  })

  it('falls back to reporting', () => {
    const layout = locatePackage([`${root}/Actividad/reporting/events-2025-00000-of-00001.json`])
    expect(layout.activity).toMatchObject({ stream: 'reporting', shards: [`${root}/Actividad/reporting/events-2025-00000-of-00001.json`] })
  })

  it('reports unknown activity folders', () => {
    const layout = locatePackage([`${root}/Actividad/analitica/events-2025-00000-of-00001.json`])
    expect(layout.activity).toEqual({ stream: null, shards: [], ignoredFolders: ['analitica'] })
  })

  it('resolves payments next to the user folder', () => {
    const payments = 'Account/user_data_exports/discord_billing/payments.json'
    expect(locatePackage(['Account/user.json', payments]).payments).toBe(payments)
    expect(locatePackage(['Account/user.json']).payments).toBeUndefined()
  })
})

describe('parseJsonText', () => {
  it('strips a leading BOM', () => {
    expect(parseJsonText('﻿{"a":1}')).toEqual({ a: 1 })
  })

  it('throws on invalid JSON', () => {
    expect(() => parseJsonText('{broken')).toThrow()
  })
})

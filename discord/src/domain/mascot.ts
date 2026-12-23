import type { ArchetypeId } from './rewind'

export type MascotBody = 'bubble' | 'round' | 'spiky'
export type MascotEyes = 'bright' | 'sleepy' | 'star' | 'wink'
export type MascotMouth = 'smile' | 'flat' | 'open' | 'smirk'
export type MascotAntenna = 'twin' | 'single' | 'loops' | 'none'
export type MascotAccessory = 'none' | 'headphones' | 'halo' | 'cap'
export type MascotPalette = 'paper' | 'ink' | 'red' | 'amber' | 'green'
export type MascotBackdrop = 'orbit' | 'grid' | 'waves'

export interface MascotConfig {
  body: MascotBody
  eyes: MascotEyes
  mouth: MascotMouth
  antenna: MascotAntenna
  accessory: MascotAccessory
  palette: MascotPalette
  backdrop: MascotBackdrop
}

export const MASCOT_PALETTES: Record<MascotPalette, { body: string; ink: string; accent: string; background: string }> = {
  paper: { body: '#fbfbf7', ink: '#141414', accent: '#c8102e', background: '#fff' },
  ink: { body: '#141414', ink: '#fbfbf7', accent: '#c8102e', background: '#f1eee6' },
  red: { body: '#c8102e', ink: '#141414', accent: '#fbfbf7', background: '#fbe7ea' },
  amber: { body: '#a85a00', ink: '#141414', accent: '#fbfbf7', background: '#fbefdc' },
  green: { body: '#1f6a3b', ink: '#fbfbf7', accent: '#fbfbf7', background: '#e4f1e8' },
}

const paletteOptions = Object.keys(MASCOT_PALETTES) as MascotPalette[]

export function defaultMascotFor(archetype: ArchetypeId, seed: string): MascotConfig {
  const hash = [...seed].reduce((sum, character) => (sum * 31 + character.codePointAt(0)!) >>> 0, 7)
  const defaults: MascotConfig = {
    body: 'bubble',
    eyes: 'bright',
    mouth: 'smile',
    antenna: 'twin',
    accessory: 'none',
    palette: paletteOptions[hash % paletteOptions.length],
    backdrop: hash % 3 === 0 ? 'orbit' : hash % 3 === 1 ? 'grid' : 'waves',
  }
  const traits: Partial<Record<ArchetypeId, Partial<MascotConfig>>> = {
    'night-owl': { body: 'round', eyes: 'sleepy', accessory: 'headphones', antenna: 'twin', backdrop: 'orbit' },
    lorekeeper: { eyes: 'bright', accessory: 'cap', mouth: 'smirk' },
    'streak-scout': { eyes: 'wink', antenna: 'single', accessory: 'halo' },
    'emoji-alchemist': { eyes: 'star', mouth: 'open', antenna: 'loops' },
    'media-mage': { eyes: 'bright', accessory: 'headphones', backdrop: 'grid' },
    'dm-diplomat': { eyes: 'wink', mouth: 'smile', antenna: 'single' },
    'signal-hopper': { eyes: 'star', mouth: 'smirk', antenna: 'loops' },
    'voice-goblin': { accessory: 'headphones', mouth: 'open' },
    'reaction-machine': { eyes: 'star', antenna: 'loops' },
    lurker: { eyes: 'sleepy', mouth: 'flat' },
  }
  return { ...defaults, ...traits[archetype] }
}

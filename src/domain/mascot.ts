import type { ArchetypeId } from './rewind'

export type MascotBody = 'bubble' | 'round' | 'spiky'
export type MascotEyes = 'bright' | 'sleepy' | 'star' | 'wink'
export type MascotMouth = 'smile' | 'flat' | 'open' | 'smirk'
export type MascotAntenna = 'twin' | 'single' | 'loops' | 'none'
export type MascotAccessory = 'none' | 'headphones' | 'halo' | 'cap'
export type MascotPalette = 'cobalt' | 'butter' | 'coral' | 'mint' | 'ice'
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
  cobalt: { body: '#4646D8', ink: '#14213D', accent: '#F2D76E', background: '#E4EDF2' },
  butter: { body: '#F2D76E', ink: '#14213D', accent: '#FF826E', background: '#DCE5F4' },
  coral: { body: '#FF826E', ink: '#14213D', accent: '#F2D76E', background: '#E4EDF2' },
  mint: { body: '#8FD6BA', ink: '#14213D', accent: '#4646D8', background: '#E4EDF2' },
  ice: { body: '#E4EDF2', ink: '#14213D', accent: '#F2D76E', background: '#4646D8' },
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

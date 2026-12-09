import type { Category, Item } from './types'
import { resolveSkinImage } from './skinImages'

export function makeId(weapon: string, skin: string, st = false, wear = 'FN') {
  return `${st ? 'ST-' : ''}${weapon}|${skin}|${wear}`.toLowerCase().replace(/\s+/g, '-')
}
export function makeName(weapon: string, skin: string, st: boolean, isKnife: boolean, wear = 'Factory New') {
  const prefix = st ? 'StatTrak™ ' : ''
  return isKnife ? `${prefix}★ ${weapon} | ${skin} (${wear})` : `${prefix}${weapon} | ${skin} (${wear})`
}

type Row = [string, string, string, Category, string, number, boolean?]
const ROWS: Row[] = [
  ['P250', 'Sand Dune', 'Consumer Grade', 'weapon', '', 0.15],
  ['Glock-18', 'Water Elemental', 'Restricted', 'weapon', '', 12],
  ['P2000', 'Fire Elemental', 'Classified', 'weapon', '', 28],
  ['Tec-9', 'Fuel Injector', 'Classified', 'weapon', '', 18],
  ['P90', 'Asiimov', 'Classified', 'weapon', '', 35],
  ['USP-S', 'Kill Confirmed', 'Covert', 'weapon', '', 95],
  ['Desert Eagle', 'Blaze', 'Restricted', 'weapon', '', 420],
  ['Desert Eagle', 'Printstream', 'Covert', 'weapon', '', 85],
  ['AK-47', 'Redline', 'Classified', 'weapon', 'The Phoenix Collection', 55],
  ['AK-47', 'Vulcan', 'Covert', 'weapon', '', 180],
  ['AK-47', 'Asiimov', 'Covert', 'weapon', '', 95],
  ['AK-47', 'Bloodsport', 'Covert', 'weapon', '', 75],
  ['AK-47', 'Fire Serpent', 'Covert', 'weapon', '', 980],
  ['M4A1-S', 'Hyper Beast', 'Covert', 'weapon', '', 45],
  ['M4A1-S', 'Printstream', 'Covert', 'weapon', '', 140],
  ['M4A1-S', 'Player Two', 'Classified', 'weapon', '', 22],
  ['M4A4', 'Asiimov', 'Covert', 'weapon', '', 65],
  ['M4A4', 'Temukau', 'Covert', 'weapon', '', 48],
  ['AWP', 'Asiimov', 'Covert', 'weapon', 'The Phoenix Collection', 85],
  ['AWP', 'Hyper Beast', 'Covert', 'weapon', '', 70],
  ['AWP', 'Neo-Noir', 'Covert', 'weapon', '', 55],
  ['AWP', 'Containment Breach', 'Covert', 'weapon', '', 120],
  ['Bayonet', 'Doppler', 'Covert', 'knife', '', 450],
  ['Karambit', 'Fade', 'Covert', 'knife', '', 980],
  ['M9 Bayonet', 'Marble Fade', 'Covert', 'knife', '', 720],
  ['Butterfly Knife', 'Slaughter', 'Covert', 'knife', '', 890],
  ['Talon Knife', 'Tiger Tooth', 'Covert', 'knife', '', 380],
  ['Sport Gloves', "Pandora's Box", 'Extraordinary', 'gloves', '', 1200],
  ['Specialist Gloves', 'Crimson Kimono', 'Extraordinary', 'gloves', '', 650],
  ['USP-S', 'Printstream', 'Covert', 'weapon', '', 110],
  ['Glock-18', 'Fade', 'Restricted', 'weapon', '', 280],
  ['AK-47', 'Neon Revolution', 'Covert', 'weapon', '', 28],
  ['M4A1-S', 'Decimator', 'Classified', 'weapon', '', 18],
  ['AWP', 'Electric Hive', 'Classified', 'weapon', '', 35],
  ['Desert Eagle', 'Code Red', 'Covert', 'weapon', '', 42],
  ['FAMAS', 'Mecha Industries', 'Classified', 'weapon', '', 12],
  ['Galil AR', 'Chatterbox', 'Covert', 'weapon', '', 22],
  ['SSG 08', 'Blood in the Water', 'Classified', 'weapon', '', 45],
  ['MP9', 'Starlight Protector', 'Classified', 'weapon', '', 8],
  ['MAC-10', 'Neon Rider', 'Classified', 'weapon', '', 6],
  ['UMP-45', 'Primal Saber', 'Classified', 'weapon', '', 9],
  ['P90', 'Emerald Dragon', 'Classified', 'weapon', '', 25],
  ['Five-SeveN', 'Monkey Business', 'Classified', 'weapon', '', 14],
  ['CZ75-Auto', 'Victoria', 'Covert', 'weapon', '', 18],
  ['R8 Revolver', 'Fade', 'Covert', 'weapon', '', 95],
  ['AK-47', 'Gold Arabesque', 'Covert', 'weapon', '', 2200],
  ['AWP', 'Dragon Lore', 'Covert', 'weapon', 'The Cobblestone Collection', 8500],
  ['M4A4', 'Howl', 'Contraband', 'weapon', 'The Huntsman Collection', 4200],
  ['Karambit', 'Doppler', 'Covert', 'knife', '', 650],
  ['Butterfly Knife', 'Fade', 'Covert', 'knife', '', 1100],
]

export const sampleProvider = {
  async load(): Promise<Item[]> {
    return ROWS.map(([weapon, skin, rarity, category, collection, baseUsd, st = false]) => {
      const isKnife = category === 'knife'
      const id = makeId(weapon, skin, st)
      const name = makeName(weapon, skin, st, isKnife)
      const image = resolveSkinImage({ weapon, skin, wear: 'Factory New', stattrak: st, category })
      return {
        id, name, weapon, skin, category, rarity,
        wear: 'Factory New' as const, stattrak: st, souvenir: false, collection,
        image, basePriceUsd: baseUsd, priceSource: 'table' as const, available: true,
      }
    })
  },
}

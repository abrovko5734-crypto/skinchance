import { makeId, makeName } from './sampleCatalog'
import { resolveSkinImage } from './skinImages'
import type { Item, Wear } from './types'

export type CaseCat = 'starter' | 'arsenal' | 'collections' | 'premium' | 'expensive' | 'luxe' | 'limited' | 'exclusive'

export const CASE_CAT_LABEL: Record<CaseCat, string> = {
  starter: 'Дешёвые',
  arsenal: 'Арсенал',
  collections: 'Коллекции',
  premium: 'Популярные',
  expensive: 'Премиум',
  luxe: 'LUXE',
  limited: 'Лимитированные',
  exclusive: 'Эксклюзив',
}

/** Порядок секций на странице кейсов (как на caser.hot) */
export const CASE_CAT_ORDER: CaseCat[] = ['starter', 'arsenal', 'collections', 'premium', 'expensive', 'luxe', 'limited', 'exclusive']

export interface CaseDrop {
  itemId: string
  chance: number
  price: number
}

export interface GameCase {
  id: string
  name: string
  price: number
  image: string // path or gradient key
  hue: number
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic'
  cat: CaseCat
  tag?: string
  drops: CaseDrop[]
}

// Все дропы поддерживают любой износ (FN/MW/FT/WW/BS) — передаётся в itemId.
function d(weapon: string, skin: string, wear: string, price: number, chance: number, st = false): CaseDrop {
  return { itemId: makeId(weapon, skin, st, wear.toLowerCase()), chance, price }
}

export const CASES: GameCase[] = [
  {
    id: 'starter', name: 'Starter Case', price: 35, hue: 140, rarity: 'common', cat: 'starter', image: 'case-starter',
    drops: [
      d('P250', 'Sand Dune', 'FT', 3, 42),
      d('Tec-9', 'Fuel Injector', 'FT', 65, 28),
      d('Glock-18', 'Water Elemental', 'FT', 85, 16),
      d('P90', 'Asiimov', 'FT', 135, 9),
      d('M4A1-S', 'Player Two', 'FT', 390, 4),
      d('AK-47', 'Redline', 'FT', 480, 1),
    ],
  },
  {
    id: 'phoenix', name: 'Phoenix Case', price: 95, hue: 18, rarity: 'rare', cat: 'premium', tag: 'Popular', image: 'case-phoenix',
    drops: [
      d('P90', 'Asiimov', 'FT', 135, 32),
      d('Glock-18', 'Water Elemental', 'FT', 85, 24),
      d('AK-47', 'Redline', 'FT', 480, 20),
      d('M4A1-S', 'Hyper Beast', 'FT', 820, 14),
      d('AWP', 'Asiimov', 'FT', 1580, 7),
      d('AK-47', 'Vulcan', 'FT', 3200, 2.5),
      d('Karambit', 'Doppler', 'FN', 19500, 0.5),
    ],
  },
  {
    id: 'asiimov', name: 'Asiimov Collection', price: 180, hue: 28, rarity: 'epic', cat: 'premium', image: 'case-asiimov',
    drops: [
      d('P90', 'Asiimov', 'FT', 135, 34),
      d('M4A4', 'Asiimov', 'FT', 1150, 26),
      d('AWP', 'Asiimov', 'FT', 1580, 20),
      d('AK-47', 'Asiimov', 'FT', 2100, 12),
      d('AWP', 'Hyper Beast', 'FT', 1250, 6),
      d('M9 Bayonet', 'Doppler', 'FN', 15500, 2),
    ],
  },
  {
    id: 'hyper', name: 'Hyper Beast', price: 140, hue: 290, rarity: 'rare', cat: 'premium', image: 'case-hyper',
    drops: [
      d('Nova', 'Hyper Beast', 'FT', 120, 34),
      d('M4A1-S', 'Hyper Beast', 'FT', 820, 28),
      d('AWP', 'Hyper Beast', 'FT', 1250, 20),
      d('AK-47', 'Bloodsport', 'FT', 1650, 12),
      d('Bayonet', 'Doppler', 'FN', 8200, 4.5),
      d('Butterfly Knife', 'Doppler', 'FN', 42000, 1.5),
    ],
  },
  {
    id: 'printstream', name: 'Printstream Case', price: 240, hue: 200, rarity: 'epic', cat: 'premium', tag: 'Hot', image: 'case-print',
    drops: [
      d('Desert Eagle', 'Printstream', 'FT', 890, 36),
      d('M4A1-S', 'Printstream', 'FT', 2800, 28),
      d('AK-47', 'Vulcan', 'FT', 3200, 18),
      d('AWP', 'Neo-Noir', 'FT', 1850, 11),
      d('Talon Knife', 'Doppler', 'FN', 12500, 5),
      d('Karambit', 'Fade', 'FN', 38500, 2),
    ],
  },
  {
    id: 'doppler', name: 'Doppler Knives', price: 980, hue: 265, rarity: 'legendary', cat: 'expensive', image: 'case-doppler',
    drops: [
      d('Flip Knife', 'Doppler', 'FN', 5400, 30),
      d('Bayonet', 'Doppler', 'FN', 8200, 25),
      d('Nomad Knife', 'Doppler', 'FN', 9800, 18),
      d('M9 Bayonet', 'Doppler', 'FN', 15500, 14),
      d('Karambit', 'Doppler', 'FN', 19500, 9),
      d('Butterfly Knife', 'Doppler', 'FN', 42000, 4),
    ],
  },
  {
    id: 'fade', name: 'Fade Legends', price: 1450, hue: 320, rarity: 'legendary', cat: 'expensive', tag: 'Premium', image: 'case-fade',
    drops: [
      d('Classic Knife', 'Fade', 'FN', 11200, 32),
      d('Skeleton Knife', 'Fade', 'FN', 28500, 24),
      d('Karambit', 'Fade', 'FN', 38500, 20),
      d('Butterfly Knife', 'Fade', 'FN', 48500, 14),
      d('Sport Gloves', "Pandora's Box", 'FT', 36500, 6),
      d('Moto Gloves', 'Spearmint', 'FT', 42000, 4),
    ],
  },
  {
    id: 'gloves', name: 'Glove Box', price: 720, hue: 40, rarity: 'epic', cat: 'premium', image: 'case-gloves',
    drops: [
      d('Hand Wraps', 'Cobalt Skulls', 'FT', 9800, 32),
      d('Bloodhound Gloves', 'Charred', 'FT', 12500, 26),
      d('Driver Gloves', 'King Snake', 'FT', 18500, 20),
      d('Specialist Gloves', 'Fade', 'FT', 34500, 14),
      d('Sport Gloves', "Pandora's Box", 'FT', 36500, 6),
      d('Moto Gloves', 'Spearmint', 'FT', 42000, 2),
    ],
  },
  {
    id: 'redline', name: 'Redline Case', price: 110, hue: 0, rarity: 'rare', cat: 'premium', image: 'case-redline',
    drops: [
      d('AK-47', 'Redline', 'FT', 480, 42),
      d('AK-47', 'Redline', 'MW', 820, 26),
      d('AK-47', 'Redline', 'FT', 1450, 14, true),
      d('AWP', 'Wildfire', 'FT', 3100, 10),
      d('Flip Knife', 'Doppler', 'FN', 5400, 6),
      d('Karambit', 'Doppler', 'FN', 19500, 2),
    ],
  },
  {
    id: 'howl', name: 'Howl Legacy', price: 3200, hue: 8, rarity: 'mythic', cat: 'limited', tag: 'Legendary', image: 'case-howl',
    drops: [
      d('Desert Eagle', 'Blaze', 'FN', 9800, 32),
      d('AK-47', 'Fire Serpent', 'FT', 18500, 26),
      d('Butterfly Knife', 'Fade', 'FN', 48500, 18),
      d('Karambit', 'Fade', 'FN', 38500, 14),
      d('M4A4', 'Howl', 'FT', 92000, 7),
      d('AWP', 'Dragon Lore', 'FT', 245000, 3),
    ],
  },
  {
    id: 'budget', name: 'Budget Box', price: 18, hue: 95, rarity: 'common', cat: 'starter', image: 'case-budget',
    drops: [
      d('P250', 'Sand Dune', 'FT', 3, 48),
      d('Tec-9', 'Fuel Injector', 'FT', 65, 28),
      d('Galil AR', 'Cerberus', 'FT', 95, 14),
      d('MAG-7', 'Justice', 'FT', 95, 7),
      d('Glock-18', 'Water Elemental', 'FT', 85, 3),
    ],
  },
  {
    id: 'neon', name: 'Neon Rider', price: 85, hue: 305, rarity: 'rare', cat: 'starter', image: 'case-neon',
    drops: [
      d('MAC-10', 'Neon Rider', 'FT', 280, 36),
      d('MP9', 'Hydra', 'FT', 190, 26),
      d('FAMAS', 'Mecha Industries', 'FT', 210, 18),
      d('SSG 08', 'Bloodshot', 'FT', 340, 12),
      d('M4A1-S', 'Player Two', 'FT', 390, 6),
      d('AK-47', 'Bloodsport', 'FT', 1650, 2),
    ],
  },
  {
    id: 'containment', name: 'Containment Breach', price: 420, hue: 175, rarity: 'epic', cat: 'premium', image: 'case-contain',
    drops: [
      d('AWP', 'Containment Breach', 'FT', 4200, 30),
      d('AWP', 'Neo-Noir', 'FT', 1850, 26),
      d('M4A1-S', 'Printstream', 'FT', 2800, 20),
      d('AK-47', 'Vulcan', 'FT', 3200, 14),
      d('M9 Bayonet', 'Doppler', 'FN', 15500, 7),
      d('Karambit', 'Doppler', 'FN', 19500, 3),
    ],
  },
  {
    id: 'skeleton', name: 'Skeleton Case', price: 1100, hue: 48, rarity: 'legendary', cat: 'premium', tag: 'Limited', image: 'case-skeleton',
    drops: [
      d('Paracord Knife', 'Marble Fade', 'FN', 8900, 32),
      d('Nomad Knife', 'Doppler', 'FN', 9800, 24),
      d('Classic Knife', 'Fade', 'FN', 11200, 18),
      d('Talon Knife', 'Doppler', 'FN', 12500, 12),
      d('Skeleton Knife', 'Fade', 'FN', 28500, 10),
      d('Butterfly Knife', 'Fade', 'FN', 48500, 4),
    ],
  },
  {
    id: 'wildfire', name: 'Wildfire Case', price: 210, hue: 22, rarity: 'epic', cat: 'premium', image: 'case-wildfire',
    drops: [
      d('AWP', 'Wildfire', 'FT', 3100, 28),
      d('AK-47', 'Asiimov', 'FT', 2100, 24),
      d('M4A4', 'Temukau', 'FT', 980, 20),
      d('Desert Eagle', 'Printstream', 'FT', 890, 16),
      d('Bayonet', 'Doppler', 'FN', 8200, 8),
      d('Karambit', 'Doppler', 'FN', 19500, 4),
    ],
  },
  {
    id: 'cz', name: 'CZ Victoria', price: 65, hue: 345, rarity: 'rare', cat: 'starter', image: 'case-cz',
    drops: [
      d('CZ75-Auto', 'Victoria', 'FT', 420, 32),
      d('Five-SeveN', 'Fairy Tale', 'FT', 210, 26),
      d('Dual Berettas', 'Melondrama', 'FT', 95, 20),
      d('USP-S', 'Kill Confirmed', 'FT', 420, 14),
      d('Desert Eagle', 'Printstream', 'FT', 890, 6),
      d('Flip Knife', 'Doppler', 'FN', 5400, 2),
    ],
  },
  {
    id: 'shotgun', name: 'Shotgun Party', price: 48, hue: 70, rarity: 'common', cat: 'starter', image: 'case-shotgun',
    drops: [
      d('Nova', 'Hyper Beast', 'FT', 120, 32),
      d('XM1014', 'Tranquility', 'FT', 280, 28),
      d('MAG-7', 'Justice', 'FT', 95, 20),
      d('Sawed-Off', 'The Kraken', 'FT', 180, 14),
      d('UMP-45', 'Primal Saber', 'FT', 160, 5),
      d('M4A1-S', 'Hyper Beast', 'FT', 820, 1),
    ],
  },
  {
    id: 'vulcan', name: 'Vulcan Strike', price: 340, hue: 145, rarity: 'epic', cat: 'premium', image: 'case-vulcan',
    drops: [
      d('AK-47', 'Vulcan', 'FT', 3200, 34),
      d('AK-47', 'Bloodsport', 'FT', 1650, 26),
      d('AK-47', 'Asiimov', 'FT', 2100, 18),
      d('AK-47', 'Fire Serpent', 'FT', 18500, 12),
      d('M9 Bayonet', 'Doppler', 'FN', 15500, 7),
      d('Karambit', 'Fade', 'FN', 38500, 3),
    ],
  },
  {
    id: 'lore', name: 'Dragon Lore Vault', price: 6500, hue: 42, rarity: 'mythic', cat: 'exclusive', tag: 'Mythic', image: 'case-lore',
    drops: [
      d('AK-47', 'Fire Serpent', 'FT', 18500, 28),
      d('Sport Gloves', "Pandora's Box", 'FT', 36500, 22),
      d('Karambit', 'Fade', 'FN', 38500, 18),
      d('Butterfly Knife', 'Fade', 'FN', 48500, 16),
      d('M4A4', 'Howl', 'FT', 92000, 10),
      d('AWP', 'Dragon Lore', 'FT', 245000, 6),
    ],
  },
  {
    id: 'night', name: 'Night Ops', price: 55, hue: 220, rarity: 'common', cat: 'starter', image: 'case-night',
    drops: [
      d('USP-S', 'Kill Confirmed', 'FT', 420, 30),
      d('P2000', 'Fire Elemental', 'FT', 160, 28),
      d('Glock-18', 'Water Elemental', 'FT', 85, 22),
      d('P90', 'Asiimov', 'FT', 135, 12),
      d('AK-47', 'Redline', 'FT', 480, 6),
      d('AWP', 'Asiimov', 'FT', 1580, 2),
    ],
  },
  // ===== Арсенал — кейсы под конкретное оружие =====
  {
    id: 'ak-case', name: 'AK-47 Arsenal', price: 420, hue: 8, rarity: 'epic', cat: 'arsenal', tag: 'NEW', image: 'case-ak',
    drops: [
      d('AK-47', 'Redline', 'FN', 35, 40),
      d('AK-47', 'Bloodsport', 'FN', 90, 26),
      d('AK-47', 'Asiimov', 'FN', 50, 18),
      d('AK-47', 'Vulcan', 'FN', 55, 10),
      d('AK-47', 'Fire Serpent', 'FN', 350, 4),
      d('Karambit', 'Doppler', 'FN', 900, 2),
    ],
  },
  {
    id: 'awp-case', name: 'AWP Sniper', price: 380, hue: 210, rarity: 'epic', cat: 'arsenal', tag: 'NEW', image: 'case-awp',
    drops: [
      d('AWP', 'Neo-Noir', 'FN', 30, 34),
      d('AWP', 'Asiimov', 'FN', 45, 26),
      d('AWP', 'Hyper Beast', 'FN', 40, 18),
      d('AWP', 'Containment Breach', 'FN', 65, 12),
      d('AWP', 'Wildfire', 'FN', 110, 8),
      d('AWP', 'Dragon Lore', 'FN', 2200, 2),
    ],
  },
  {
    id: 'm4-case', name: 'M4 Arsenal', price: 300, hue: 130, rarity: 'epic', cat: 'arsenal', tag: 'NEW', image: 'case-m4',
    drops: [
      d('M4A1-S', 'Player Two', 'FN', 6, 30),
      d('M4A1-S', 'Hyper Beast', 'FN', 25, 24),
      d('M4A4', 'Temukau', 'FN', 9, 20),
      d('M4A1-S', 'Printstream', 'FN', 75, 14),
      d('M4A4', 'Asiimov', 'FN', 50, 8),
      d('M4A4', 'Howl', 'FN', 420, 4),
    ],
  },
  {
    id: 'pistol-case', name: 'Pistol Case', price: 160, hue: 45, rarity: 'rare', cat: 'arsenal', image: 'case-pistol',
    drops: [
      d('Glock-18', 'Water Elemental', 'FN', 1.2, 30),
      d('USP-S', 'Kill Confirmed', 'FN', 8, 26),
      d('CZ75-Auto', 'Victoria', 'FN', 9, 20),
      d('Desert Eagle', 'Printstream', 'FN', 12, 16),
      d('Desert Eagle', 'Blaze', 'FN', 180, 6),
      d('Flip Knife', 'Doppler', 'FN', 180, 2),
    ],
  },
  {
    id: 'sniper-case', name: 'Sniper Case', price: 340, hue: 195, rarity: 'epic', cat: 'arsenal', image: 'case-sniper',
    drops: [
      d('SSG 08', 'Bloodshot', 'FN', 6, 30),
      d('AWP', 'Neo-Noir', 'FN', 30, 26),
      d('AWP', 'Asiimov', 'FN', 45, 20),
      d('AWP', 'Hyper Beast', 'FN', 40, 14),
      d('AWP', 'Wildfire', 'FN', 110, 8),
      d('Karambit', 'Fade', 'FN', 1400, 2),
    ],
  },
  // ===== Коллекции =====
  {
    id: 'phoenix-col', name: 'The Phoenix Collection', price: 260, hue: 25, rarity: 'epic', cat: 'collections', image: 'case-phoenix-col',
    drops: [
      d('P90', 'Asiimov', 'FN', 4, 30),
      d('AK-47', 'Redline', 'FN', 35, 26),
      d('AWP', 'Asiimov', 'FN', 45, 18),
      d('AK-47', 'Vulcan', 'FN', 55, 14),
      d('M9 Bayonet', 'Doppler', 'FN', 380, 8),
      d('Butterfly Knife', 'Doppler', 'FN', 1200, 4),
    ],
  },
  {
    id: 'huntsman-col', name: 'The Huntsman Collection', price: 2400, hue: 330, rarity: 'legendary', cat: 'collections', tag: 'Premium', image: 'case-huntsman',
    drops: [
      d('M4A4', 'Howl', 'FN', 420, 30),
      d('AWP', 'Dragon Lore', 'FN', 2200, 26),
      d('AK-47', 'Fire Serpent', 'FN', 350, 20),
      d('Moto Gloves', 'Spearmint', 'FN', 650, 14),
      d('Sport Gloves', "Pandora's Box", 'FN', 700, 8),
      d('Karambit', 'Fade', 'FN', 1400, 2),
    ],
  },
  {
    id: 'chroma-col', name: 'Chroma Collection', price: 520, hue: 280, rarity: 'legendary', cat: 'collections', image: 'case-chroma',
    drops: [
      d('AK-47', 'Bloodsport', 'FN', 90, 30),
      d('M4A1-S', 'Printstream', 'FN', 75, 26),
      d('AWP', 'Containment Breach', 'FN', 65, 20),
      d('Specialist Gloves', 'Fade', 'FN', 500, 14),
      d('Butterfly Knife', 'Fade', 'FN', 1500, 8),
      d('Karambit', 'Doppler', 'FN', 900, 2),
    ],
  },
  {
    id: 'cobble-col', name: 'The Cobblestone Collection', price: 1800, hue: 35, rarity: 'legendary', cat: 'collections', image: 'case-cobble',
    drops: [
      d('AWP', 'Dragon Lore', 'FN', 2200, 30),
      d('AK-47', 'Fire Serpent', 'FN', 350, 26),
      d('M4A4', 'Howl', 'FN', 420, 20),
      d('Driver Gloves', 'King Snake', 'FN', 200, 14),
      d('Talon Knife', 'Doppler', 'FN', 220, 8),
      d('Karambit', 'Fade', 'FN', 1400, 2),
    ],
  },
  // ===== LUXE — топовый тир =====
  {
    id: 'doppler-vault', name: 'Doppler Vault', price: 14000, hue: 265, rarity: 'mythic', cat: 'luxe', tag: 'HOT', image: 'case-doppler-vault',
    drops: [
      d('Karambit', 'Doppler', 'FN', 900, 30),
      d('Butterfly Knife', 'Doppler', 'FN', 1200, 24),
      d('M9 Bayonet', 'Doppler', 'FN', 380, 18),
      d('Talon Knife', 'Doppler', 'FN', 220, 14),
      d('Bayonet', 'Doppler', 'FN', 300, 10),
      d('Nomad Knife', 'Doppler', 'FN', 260, 4),
    ],
  },
  {
    id: 'fade-vault', name: 'Fade Vault', price: 22000, hue: 320, rarity: 'mythic', cat: 'luxe', tag: 'HOT', image: 'case-fade-vault',
    drops: [
      d('Karambit', 'Fade', 'FN', 1400, 30),
      d('Butterfly Knife', 'Fade', 'FN', 1500, 24),
      d('Classic Knife', 'Fade', 'FN', 420, 18),
      d('Skeleton Knife', 'Fade', 'FN', 800, 14),
      d('Specialist Gloves', 'Fade', 'FN', 500, 10),
      d('Moto Gloves', 'Spearmint', 'FN', 650, 4),
    ],
  },
  {
    id: 'karambit-case', name: 'Karambit Case', price: 9500, hue: 350, rarity: 'mythic', cat: 'luxe', image: 'case-karambit',
    drops: [
      d('Karambit', 'Doppler', 'FN', 900, 40),
      d('Karambit', 'Fade', 'FN', 1400, 30),
      d('Butterfly Knife', 'Doppler', 'FN', 1200, 20),
      d('Butterfly Knife', 'Fade', 'FN', 1500, 8),
      d('M9 Bayonet', 'Doppler', 'FN', 380, 2),
    ],
  },
  {
    id: 'luxury-gloves', name: 'Luxury Gloves', price: 18000, hue: 45, rarity: 'mythic', cat: 'luxe', image: 'case-luxgloves',
    drops: [
      d('Sport Gloves', "Pandora's Box", 'FN', 700, 34),
      d('Moto Gloves', 'Spearmint', 'FN', 650, 28),
      d('Specialist Gloves', 'Fade', 'FN', 500, 20),
      d('Driver Gloves', 'King Snake', 'FN', 200, 12),
      d('Bloodhound Gloves', 'Charred', 'FN', 120, 4),
      d('Hand Wraps', 'Cobalt Skulls', 'FN', 90, 2),
    ],
  },
  // ===== Лимитированные =====
  {
    id: 'stattrak-case', name: 'StatTrak Case', price: 380, hue: 200, rarity: 'epic', cat: 'limited', tag: 'NEW', image: 'case-stattrak',
    drops: [
      d('AK-47', 'Redline', 'FN', 90, 40, true),
      d('AWP', 'Asiimov', 'FN', 45, 26, true),
      d('M4A1-S', 'Hyper Beast', 'FN', 25, 20, true),
      d('AK-47', 'Vulcan', 'FN', 55, 10, true),
      d('M9 Bayonet', 'Doppler', 'FN', 380, 4),
    ],
  },
  {
    id: 'dragon-vault', name: 'Dragon Vault', price: 4800, hue: 10, rarity: 'mythic', cat: 'limited', tag: 'LIMITED', image: 'case-dragon',
    drops: [
      d('AWP', 'Dragon Lore', 'FN', 2200, 40),
      d('M4A4', 'Howl', 'FN', 420, 30),
      d('AK-47', 'Fire Serpent', 'FN', 350, 18),
      d('Sport Gloves', "Pandora's Box", 'FN', 700, 8),
      d('Karambit', 'Fade', 'FN', 1400, 4),
    ],
  },
  // ===== Эксклюзив =====
  {
    id: 'mythic-vault', name: 'Mythic Vault', price: 36000, hue: 300, rarity: 'mythic', cat: 'exclusive', tag: 'LIMITED', image: 'case-mythic',
    drops: [
      d('Butterfly Knife', 'Fade', 'FN', 1500, 34),
      d('Karambit', 'Fade', 'FN', 1400, 28),
      d('AWP', 'Dragon Lore', 'FN', 2200, 20),
      d('M4A4', 'Howl', 'FN', 420, 12),
      d('Moto Gloves', 'Spearmint', 'FN', 650, 4),
      d('Sport Gloves', "Pandora's Box", 'FN', 700, 2),
    ],
  },
  // ===== Новые кейсы =====
  {
    id: 'gamma', name: 'Gamma Case', price: 30, hue: 160, rarity: 'common', cat: 'starter', image: 'case-gamma',
    drops: [
      d('Galil AR', 'Chatterbox', 'FT', 8, 30),
      d('FAMAS', 'Mecha Industries', 'FT', 6, 26),
      d('MAG-7', 'Justice', 'FT', 5, 20),
      d('Nova', 'Hyper Beast', 'FT', 7, 14),
      d('Glock-18', 'Water Elemental', 'FT', 4, 8),
      d('M4A1-S', 'Player Two', 'FT', 15, 2),
    ],
  },
  {
    id: 'prisma', name: 'Prisma Case', price: 75, hue: 265, rarity: 'rare', cat: 'starter', tag: 'NEW', image: 'case-prisma',
    drops: [
      d('MAC-10', 'Neon Rider', 'FT', 20, 32),
      d('MP9', 'Hydra', 'FT', 12, 26),
      d('SSG 08', 'Bloodshot', 'FT', 18, 20),
      d('Desert Eagle', 'Printstream', 'FT', 22, 14),
      d('AK-47', 'Bloodsport', 'FT', 60, 6),
      d('Flip Knife', 'Doppler', 'FN', 180, 2),
    ],
  },
  {
    id: 'recoil', name: 'Recoil Case', price: 190, hue: 15, rarity: 'epic', cat: 'premium', image: 'case-recoil',
    drops: [
      d('AK-47', 'Redline', 'FT', 35, 30),
      d('AK-47', 'Vulcan', 'FT', 55, 24),
      d('AWP', 'Asiimov', 'FT', 45, 20),
      d('AWP', 'Neo-Noir', 'FT', 30, 14),
      d('M4A1-S', 'Hyper Beast', 'FT', 25, 10),
      d('Karambit', 'Doppler', 'FN', 900, 2),
    ],
  },
  {
    id: 'clutch', name: 'Clutch Case', price: 680, hue: 55, rarity: 'legendary', cat: 'premium', tag: 'HOT', image: 'case-clutch',
    drops: [
      d('AWP', 'Dragon Lore', 'FT', 2200, 26),
      d('AK-47', 'Fire Serpent', 'FT', 350, 24),
      d('M4A4', 'Howl', 'FT', 420, 20),
      d('Karambit', 'Doppler', 'FN', 900, 16),
      d('Karambit', 'Fade', 'FN', 1400, 10),
      d('Butterfly Knife', 'Fade', 'FN', 1500, 4),
    ],
  },
  {
    id: 'souvenir', name: 'Souvenir Case', price: 540, hue: 210, rarity: 'epic', cat: 'limited', tag: 'NEW', image: 'case-souvenir',
    drops: [
      d('USP-S', 'Kill Confirmed', 'FT', 8, 30),
      d('Glock-18', 'Water Elemental', 'FT', 4, 26),
      d('Desert Eagle', 'Printstream', 'FT', 22, 20),
      d('AK-47', 'Asiimov', 'FT', 50, 14),
      d('AWP', 'Asiimov', 'FT', 45, 8),
      d('Skeleton Knife', 'Fade', 'FN', 800, 2),
    ],
  },
  {
    id: 'nightmare', name: 'Nightmare Case', price: 2600, hue: 275, rarity: 'mythic', cat: 'luxe', tag: 'HOT', image: 'case-nightmare',
    drops: [
      d('Karambit', 'Doppler', 'FN', 900, 30),
      d('Karambit', 'Fade', 'FN', 1400, 26),
      d('Butterfly Knife', 'Doppler', 'FN', 1200, 20),
      d('Classic Knife', 'Fade', 'FN', 420, 14),
      d('M4A4', 'Howl', 'FN', 420, 8),
      d('AWP', 'Dragon Lore', 'FN', 2200, 2),
    ],
  },
  {
    id: 'jackpot', name: 'Jackpot Case', price: 1200, hue: 45, rarity: 'legendary', cat: 'exclusive', tag: 'JACKPOT', image: 'case-jackpot',
    drops: [
      d('Karambit', 'Doppler', 'FN', 900, 34),
      d('Butterfly Knife', 'Doppler', 'FN', 1200, 28),
      d('M9 Bayonet', 'Doppler', 'FN', 380, 20),
      d('Karambit', 'Fade', 'FN', 1400, 12),
      d('Butterfly Knife', 'Fade', 'FN', 1500, 5),
      d('AWP', 'Dragon Lore', 'FN', 2200, 1),
    ],
  },
]

const WEAR_MAP: Record<string, Wear> = {
  fn: 'Factory New', mw: 'Minimal Wear', ft: 'Field-Tested', ww: 'Well-Worn', bs: 'Battle-Scarred',
}

/** Приблизительная редкость дропа по цене — для отображения до котировки рынка. */
export function rarityForPrice(price: number): string {
  if (price < 5) return 'Consumer Grade'
  if (price < 60) return 'Industrial Grade'
  if (price < 150) return 'Mil-Spec'
  if (price < 400) return 'Restricted'
  if (price < 1200) return 'Classified'
  if (price < 8000) return 'Covert'
  return 'Extraordinary'
}

const WEAPON_FIX: Record<string, string> = {
  'ak-47': 'AK-47', 'm4a1-s': 'M4A1-S', 'm4a4': 'M4A4', 'awp': 'AWP', 'p90': 'P90',
  'p250': 'P250', 'tec-9': 'Tec-9', 'glock-18': 'Glock-18', 'usp-s': 'USP-S',
  'desert-eagle': 'Desert Eagle', 'galil-ar': 'Galil AR', 'ssg-08': 'SSG 08',
  'mac-10': 'MAC-10', 'mp9': 'MP9', 'ump-45': 'UMP-45', 'xm1014': 'XM1014',
  'mag-7': 'MAG-7', 'sawed-off': 'Sawed-Off', 'cz75-auto': 'CZ75-Auto',
  'five-seven': 'Five-SeveN', 'dual-berettas': 'Dual Berettas', 'famas': 'FAMAS',
  'nova': 'Nova', 'aug': 'AUG', 'sg-553': 'SG 553', 'scar-20': 'SCAR-20',
  'g3sg1': 'G3SG1', 'p2000': 'P2000', 'm4a1': 'M4A1', 'mp7': 'MP7', 'mp5-sd': 'MP5-SD',
  'bayonet': 'Bayonet', 'flip-knife': 'Flip Knife', 'm9-bayonet': 'M9 Bayonet',
  'butterfly-knife': 'Butterfly Knife', 'talon-knife': 'Talon Knife',
  'skeleton-knife': 'Skeleton Knife', 'nomad-knife': 'Nomad Knife',
  'classic-knife': 'Classic Knife', 'paracord-knife': 'Paracord Knife',
  'karambit': 'Karambit', 'stiletto': 'Stiletto', 'ursus': 'Ursus',
  'navaja': 'Navaja', 'survival-knife': 'Survival Knife',
  'sport-gloves': 'Sport Gloves', 'moto-gloves': 'Moto Gloves',
  'driver-gloves': 'Driver Gloves', 'specialist-gloves': 'Specialist Gloves',
  'hand-wraps': 'Hand Wraps', 'bloodhound-gloves': 'Bloodhound Gloves',
}

const cap = (s: string) => s.replace(/(^|[\s-])([a-z])/g, (_, p, c) => p + c.toUpperCase())

/** CaseDrop → полноценный Item с реальным изображением для рулетки/инвентаря. */
export function dropToItem(drop: CaseDrop, rarity?: string): Item {
  const st = drop.itemId.startsWith('st-')
  const body = st ? drop.itemId.slice(3) : drop.itemId
  const [weaponRaw = '', skinRaw = '', wearKey = ''] = body.split('|')
  const skin = cap(skinRaw.replace(/-/g, ' '))
  const wear = WEAR_MAP[wearKey.toLowerCase()] ?? 'Factory New'
  const isKnife = /knife|bayonet|karambit|butterfly|talon|nomad|stiletto|ursus|navaja|paracord|skeleton|classic|flip/i.test(weaponRaw)
  const isGloves = /gloves|wraps/i.test(weaponRaw)
  const category = isKnife ? 'knife' : isGloves ? 'gloves' : 'weapon'
  const wname = WEAPON_FIX[weaponRaw] ?? cap(weaponRaw.replace(/-/g, ' '))
  const name = makeName(wname, skin, st, isKnife, wear)
  return {
    id: drop.itemId,
    name,
    weapon: wname,
    skin,
    category,
    rarity: rarity ?? rarityForPrice(drop.price),
    wear,
    stattrak: st,
    souvenir: false,
    collection: '',
    image: resolveSkinImage({ weapon: wname, skin, wear, stattrak: st, category }),
    basePriceUsd: drop.price,
    price: drop.price,
    priceSource: 'table',
    available: true,
  }
}

/** Криптостойкий ролл 0..100 — результат определяется ДО анимации. */
export function rollCase(c: GameCase): CaseDrop {
  const a = new Uint32Array(1)
  crypto.getRandomValues(a)
  const roll = (a[0] / 2 ** 32) * 100
  let acc = 0
  for (const drop of c.drops) {
    acc += drop.chance
    if (roll < acc) return drop
  }
  return c.drops[c.drops.length - 1]
}

export const openCase = rollCase

export const RARITY_LABEL: Record<GameCase['rarity'], string> = {
  common: 'Обычный',
  rare: 'Редкий',
  epic: 'Эпический',
  legendary: 'Легендарный',
  mythic: 'Мифический',
}

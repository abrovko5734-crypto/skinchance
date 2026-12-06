import { EMPTY_QUERY, RARITIES, type Item, type Query, type Category, type Entry } from './types'
import { sampleProvider } from './sampleCatalog'
import { resolveSkinImage } from './skinImages'

export const BYMYKEL_SKINS = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins_not_grouped.json'

export const remoteProvider = (url: string) => ({
  async load() {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Каталог: HTTP ${res.status}`)
    const raw: any[] = await res.json()
    return raw
      .filter((r) => {
        const wear = (r.wear?.name ?? '').toLowerCase()
        return wear === 'factory new' || wear === 'fn'
      })
      .map((r): Item => {
        const cat: Category = r.category?.name === 'Knives' ? 'knife' : r.category?.name === 'Gloves' ? 'gloves' : 'weapon'
        const weapon = r.weapon?.name ?? ''
        const skin = r.pattern?.name ?? ''
        const st = !!r.stattrak
        const image = r.image || resolveSkinImage({ weapon, skin, wear: 'Factory New', stattrak: st, category: cat })
        return {
          id: String(r.id ?? `${st ? 'st-' : ''}${weapon}|${skin}|FN`),
          name: r.name?.includes('(Factory New)') ? r.name : `${r.name} (Factory New)`,
          weapon, skin, category: cat, rarity: r.rarity?.name ?? '', wear: 'Factory New',
          stattrak: st, souvenir: !!r.souvenir, collection: r.collections?.[0]?.name ?? '',
          image, basePriceUsd: null, priceSource: null, available: true,
        }
      })
  },
})

const rank = (r: string) => RARITIES.indexOf(r as never)

class ItemCatalog {
  private items: Item[] = []
  private loaded = false
  private loading: Promise<void> | null = null

  async load() {
    if (this.loaded) return
    if (this.loading) return this.loading
    this.loading = (async () => {
      try {
        const url = (import.meta as any).env?.VITE_CATALOG_URL || BYMYKEL_SKINS
        this.items = await remoteProvider(url).load()
        if (this.items.length < 20) this.items = await sampleProvider.load()
      } catch {
        this.items = await sampleProvider.load()
      }
      this.items = this.items.filter((i) => i.wear === 'Factory New')
      this.loaded = true
    })()
    return this.loading
  }

  async all(): Promise<Item[]> { await this.load(); return this.items }
  async byId(id: string): Promise<Item | null> { await this.load(); return this.items.find((i) => i.id === id) ?? null }

  async search(q: Query = EMPTY_QUERY): Promise<Entry[]> {
    await this.load()
    let list = this.items.filter((i) => i.available)
    if (q.text) {
      const t = q.text.toLowerCase()
      list = list.filter((i) => i.name.toLowerCase().includes(t) || i.weapon.toLowerCase().includes(t) || i.skin.toLowerCase().includes(t))
    }
    if (q.category !== 'all') list = list.filter((i) => i.category === q.category)
    if (q.weapon) list = list.filter((i) => i.weapon === q.weapon)
    if (q.rarity) list = list.filter((i) => i.rarity === q.rarity)
    if (q.min != null) list = list.filter((i) => (i.basePriceUsd ?? 0) >= q.min!)
    if (q.max != null) list = list.filter((i) => (i.basePriceUsd ?? Infinity) <= q.max!)
    list = [...list].sort((a, b) => {
      switch (q.sort) {
        case 'price-asc': return (a.basePriceUsd ?? 0) - (b.basePriceUsd ?? 0)
        case 'name': return a.name.localeCompare(b.name)
        case 'rarity': return rank(b.rarity) - rank(a.rarity)
        case 'popular': return rank(b.rarity) - rank(a.rarity) || (b.basePriceUsd ?? 0) - (a.basePriceUsd ?? 0)
        default: return (b.basePriceUsd ?? 0) - (a.basePriceUsd ?? 0)
      }
    })
    return list.map((item) => ({ item }))
  }

  async closest(maxUsd: number, minUsd: number, exclude?: Item): Promise<Item | null> {
    await this.load()
    const candidates = this.items
      .filter((i) => i.available && i.id !== exclude?.id && (i.basePriceUsd ?? 0) >= minUsd && (i.basePriceUsd ?? 0) <= maxUsd)
      .sort((a, b) => Math.abs((a.basePriceUsd ?? 0) - (maxUsd + minUsd) / 2) - Math.abs((b.basePriceUsd ?? 0) - (maxUsd + minUsd) / 2))
    return candidates[0] ?? null
  }

  async refreshPrices(_items: Item[]): Promise<void> {}
  getWeapons(): string[] {
    const set = new Set(this.items.map((i) => i.weapon))
    return [...set].sort()
  }
}
export const catalog = new ItemCatalog()

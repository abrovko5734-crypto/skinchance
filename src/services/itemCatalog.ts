import { EMPTY_QUERY, RARITIES, type Item, type Query, type Category, type Entry } from './types'
import { sampleProvider } from './sampleCatalog'
import { resolveSkinImage } from './skinImages'
import { fetchMarketPrices } from './marketPrices'
import { usdOf, withPrice } from './pricing'

export const BYMYKEL_SKINS = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins_not_grouped.json'

export const remoteProvider = (url: string) => ({
  async load() {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Каталог: HTTP ${res.status}`)
    const raw: any[] = await res.json()
    return raw
      .map((r): Item => {
        const cat: Category = r.category?.name === 'Knives' ? 'knife' : r.category?.name === 'Gloves' ? 'gloves' : 'weapon'
        const weapon = r.weapon?.name ?? ''
        const skin = r.pattern?.name ?? ''
        const st = !!r.stattrak
        const wear = (r.wear?.name ?? 'Factory New') as Item['wear']
        const image = r.image || resolveSkinImage({ weapon, skin, wear, stattrak: st, category: cat })
        const name = r.name?.includes('(') ? r.name : `${r.name} (${wear})`
        return {
          id: String(r.id ?? `${st ? 'st-' : ''}${weapon}|${skin}|${wear}`),
          name,
          weapon, skin, category: cat, rarity: r.rarity?.name ?? '', wear,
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
      // Каждому предмету даём рабочую USD-оценку (market → table → rarity)
      this.items = this.items.map((i) => withPrice(i))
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
    if (q.wear) list = list.filter((i) => i.wear === q.wear)
    if (q.special === 'stattrak') list = list.filter((i) => i.stattrak)
    if (q.special === 'souvenir') list = list.filter((i) => i.souvenir)
    if (q.min != null) list = list.filter((i) => (usdOf(i) ?? 0) >= q.min!)
    if (q.max != null) list = list.filter((i) => (usdOf(i) ?? Infinity) <= q.max!)
    list = [...list].sort((a, b) => {
      switch (q.sort) {
        case 'price-asc': return (usdOf(a) ?? 0) - (usdOf(b) ?? 0)
        case 'name': return a.name.localeCompare(b.name)
        case 'rarity': return rank(b.rarity) - rank(a.rarity)
        case 'popular': return rank(b.rarity) - rank(a.rarity) || (usdOf(b) ?? 0) - (usdOf(a) ?? 0)
        default: return (usdOf(b) ?? 0) - (usdOf(a) ?? 0)
      }
    })
    return list.map((item) => ({ item }))
  }

  /** Предмет с ценой, ближайшей к maxUsd (в USD). */
  async closest(maxUsd: number, minUsd: number, exclude?: Item): Promise<Item | null> {
    await this.load()
    const mid = (maxUsd + minUsd) / 2
    const candidates = this.items
      .filter((i) => i.available && i.id !== exclude?.id)
      .map((i) => ({ i, p: usdOf(i) }))
      .filter((x): x is { i: Item; p: number } => x.p != null && x.p >= minUsd && x.p <= maxUsd)
      .sort((a, b) => Math.abs(a.p - mid) - Math.abs(b.p - mid))
    return candidates[0] ? withPrice(candidates[0].i) : null
  }

  /** Подтягивает живые цены Steam Market для пачки предметов (по 20 имён за запрос). */
  async refreshPrices(items: Item[]): Promise<void> {
    const todo = items.filter((i) => i.name)
    for (let i = 0; i < todo.length; i += 20) {
      const batch = todo.slice(i, i + 20)
      const prices = await fetchMarketPrices(batch)
      for (const it of batch) {
        const usd = prices[it.name]
        if (usd != null) {
          it.price = usd
          it.basePriceUsd = it.basePriceUsd ?? usd
          it.priceSource = 'market'
        }
      }
    }
  }

  async weapons(): Promise<string[]> {
    await this.load()
    return this.getWeapons()
  }
  getWeapons(): string[] {
    const set = new Set(this.items.map((i) => i.weapon))
    return [...set].sort()
  }
}
export const catalog = new ItemCatalog()

import { catalog } from './itemCatalog'
import { dropToItem, type GameCase } from './cases'
import { makeName } from './sampleCatalog'
import { usdToDp } from '../lib/storage'
import { tablePriceUsd } from './priceTable'
import type { Item } from './types'

export interface WeightedItem {
  item: Item
  chance: number
}

/**
 * Резолвит дропы кейса в настоящие предметы каталога (имя, изображение)
 * и подтягивает реальные цены Steam Market через /api/prices.
 * Если цена недоступна — item.price = null («Цена недоступна»), без выдуманных значений.
 */
export async function resolveCase(c: GameCase): Promise<WeightedItem[]> {
  const items: Item[] = []
  for (const d of c.drops) {
    const found = await catalog.byId(d.itemId)
    if (found) {
      const it = { ...found }
      if (it.wear === 'Factory New') it.name = makeName(it.weapon, it.skin, it.stattrak, it.category === 'knife')
      items.push(it)
    } else {
      items.push(dropToItem(d))
    }
  }
  await catalog.refreshPrices(items).catch(() => {})
  return c.drops.map((d, i) => {
    const it = items[i]
    // Оставляем цену только из реального источника (Steam) или таблицы оценок
    if (it.priceSource !== 'market' && it.priceSource !== 'table' && it.priceSource !== 'estimate') it.price = null
    return { item: it, chance: d.chance }
  })
}

/** Округление вверх до «красивого» числа: 1/1.5/2/2.5/3/4/5/7.5 ×10ⁿ. */
export function niceDpCeil(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 0
  for (let k = Math.floor(Math.log10(v)); k < 9; k++) {
    const mag = Math.pow(10, k)
    for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 7.5]) {
      const s = m * mag
      if (s >= v - 1e-9) return Math.round(s)
    }
  }
  return Math.ceil(v / 1e8) * 1e8
}

/**
 * Цена кейса в DP: не ниже конфиг-цены, но минимум 1.18× от средней
 * DP-стоимости дропов (честный дом-edge), округлённая до красивого числа.
 */
export function casePriceDp(c: GameCase): number {
  const vals = c.drops
    .map((d) => tablePriceUsd(dropToItem(d)))
    .filter((p): p is number => p != null)
    .map(usdToDp)
    .map(niceDpCeil)
  if (!vals.length) return niceDpCeil(c.price)
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
  return niceDpCeil(Math.max(c.price, avg * 1.18))
}

/** Криптостойкий выбор WeightedItem по шансам. */
export function pickWeighted(list: WeightedItem[]): WeightedItem {
  const a = new Uint32Array(1)
  crypto.getRandomValues(a)
  const roll = (a[0] / 2 ** 32) * 100
  let acc = 0
  for (const w of list) {
    acc += w.chance
    if (roll < acc) return w
  }
  return list[list.length - 1]
}

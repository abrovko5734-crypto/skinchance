import { rarityPriceUsd, tablePriceUsd } from './priceTable'
import type { Item } from './types'

/**
 * Итоговая цена предмета в USD.
 * Приоритет: реальная котировка (item.price) → оценка каталога (basePriceUsd)
 * → курируемая таблица → грубая оценка по редкости.
 */
export function usdOf(item: Item): number | null {
  return item.price ?? item.basePriceUsd ?? tablePriceUsd(item) ?? rarityPriceUsd(item)
}

/** Копия предмета с гарантированно заполненной ценой USD. */
export function withPrice(item: Item): Item {
  if (item.price != null) return item
  const p = usdOf(item)
  return p != null ? { ...item, price: p } : item
}

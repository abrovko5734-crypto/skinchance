import type { Currency } from '../services/types'
export function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem('sc.' + key); return v ? (JSON.parse(v) as T) : fallback } catch { return fallback }
}
export function save(key: string, v: unknown) {
  try { localStorage.setItem('sc.' + key, JSON.stringify(v)) } catch {}
}
export function loadCurrency(): Currency {
  const c = load<string>('currency', 'UAH')
  return c === 'UAH' || c === 'RUB' || c === 'USD' ? c : 'UAH'
}
export function saveCurrency(c: Currency) { save('currency', c) }

// ===== DP — внутренняя валюта сайта (1 DP = 0.50 грн) =====
const DP_UAH = 0.5
let usdUah = 41.5 // UAH за 1 USD, обновляется из fetchRates
export function setUsdRate(uahPerUsd: number) { if (uahPerUsd > 0) usdUah = uahPerUsd }
export function usdToDp(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0
  return Math.round(usd * (usdUah / DP_UAH) * 100) / 100
}
export function dpToUsd(dp: number): number {
  if (!Number.isFinite(dp) || dp <= 0) return 0
  return dp * (DP_UAH / usdUah)
}
const dpFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
export function money(dp: number): string {
  return `${dpFmt.format(Math.round(dp))} DP`
}
/** Цена предмета в USD → строка в DP (для карточек/истории). */
export function moneyDpUsd(usd: number | null | undefined): string {
  if (usd == null || !Number.isFinite(usd)) return '—'
  return money(usdToDp(usd))
}

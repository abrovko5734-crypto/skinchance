import type { Currency, Rates } from './types'

const FALLBACK: Rates = { UAH: 41.5, RUB: 97.0, USD: 1, updatedAt: new Date().toISOString(), source: 'fallback' }
let cached: Rates | null = null
let lastFetch = 0
const CACHE_MS = 60 * 60 * 1000

export async function fetchRates(): Promise<Rates> {
  const now = Date.now()
  if (cached && now - lastFetch < CACHE_MS) return cached
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error('rates http')
    const data = await res.json()
    if (data.result !== 'success' || !data.rates) throw new Error('bad payload')
    const rates: Rates = {
      USD: 1,
      UAH: Number(data.rates.UAH) || FALLBACK.UAH,
      RUB: Number(data.rates.RUB) || FALLBACK.RUB,
      updatedAt: data.time_last_update_utc || new Date().toISOString(),
      source: 'open.er-api.com',
    }
    cached = rates; lastFetch = now
    try { localStorage.setItem('sc.rates', JSON.stringify(rates)) } catch {}
    return rates
  } catch {
    try {
      const raw = localStorage.getItem('sc.rates')
      if (raw) {
        const p = JSON.parse(raw) as Rates
        if (p.UAH && p.RUB) { cached = { ...p, source: p.source + ' (cached)' }; return cached }
      }
    } catch {}
    cached = FALLBACK
    return FALLBACK
  }
}

export function convertUsd(usd: number, currency: Currency, rates: Rates): number {
  if (!Number.isFinite(usd) || usd < 0) return 0
  const rate = rates[currency] || 1
  if (currency === 'USD') return Math.round(usd * 100) / 100
  return Math.round(usd * rate * 100) / 100
}

export function formatMoney(amount: number, currency: Currency): string {
  if (!Number.isFinite(amount)) return '—'
  const symbols: Record<Currency, string> = { UAH: '₴', RUB: '₽', USD: '$' }
  const locales: Record<Currency, string> = { UAH: 'uk-UA', RUB: 'ru-RU', USD: 'en-US' }
  const formatted = amount.toLocaleString(locales[currency], {
    minimumFractionDigits: currency === 'USD' ? 2 : 0,
    maximumFractionDigits: currency === 'USD' ? 2 : 0,
  })
  return `${symbols[currency]}${formatted}`
}

export function getCurrencyLabel(c: Currency): string {
  return { UAH: 'UAH ₴', RUB: 'RUB ₽', USD: 'USD $' }[c]
}

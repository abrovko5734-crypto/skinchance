import { useCallback, useEffect, useState } from 'react'
import { Navbar, type Tab } from './components/Navbar'
import { HomePage } from './components/HomePage'
import { ShopPage } from './components/ShopPage'
import { SkinLabPage } from './components/SkinLabPage'
import { ProfilePage } from './components/ProfilePage'
import { AdminPanel } from './components/AdminPanel'
import { fetchMe, emitEvent, isAdminUser, type AuthState, type User } from './lib/auth'
import { load, save, loadCurrency, saveCurrency } from './lib/storage'
import { fetchRates, convertUsd, formatMoney } from './services/currency'
import { catalog } from './services/itemCatalog'
import type { Currency, Item, LabProgress, Order, Rates } from './services/types'
import { LAB_LEVELS } from './services/types'

const uid = () => Math.random().toString(36).slice(2, 10)
const EMPTY_LAB: LabProgress = { level: 1, xp: 0, xpToNext: 100, title: 'Новичок', achievements: [], dailyStreak: 0, lastDaily: null, collections: {} }

function calcLab(xp: number, prev: LabProgress): LabProgress {
  let level = 1, title = 'Новичок'
  for (const l of LAB_LEVELS) { if (xp >= l.xp) { level = l.level; title = l.title } }
  const next = LAB_LEVELS.find((l) => l.level === level + 1)
  return { ...prev, level, xp, title, xpToNext: next ? next.xp - xp : 0 }
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' })
  const [tab, setTab] = useState<Tab>('home')
  const [currency, setCurrencyState] = useState<Currency>('UAH')
  const [rates, setRates] = useState<Rates>({ UAH: 41.5, RUB: 97, USD: 1, updatedAt: new Date().toISOString(), source: 'init' })
  const [orders, setOrders] = useState<Order[]>([])
  const [lab, setLab] = useState<LabProgress>(EMPTY_LAB)
  const [promoHistory, setPromoHistory] = useState<{ code: string; at: string }[]>([])
  const [toasts, setToasts] = useState<{ id: string; m: string }[]>([])
  const [promoInput, setPromoInput] = useState('')
  const [checkoutItem, setCheckoutItem] = useState<Item | null>(null)

  const toast = useCallback((m: string) => {
    const id = uid(); setToasts((t) => [...t, { id, m }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])
  const setCurrency = (c: Currency) => { setCurrencyState(c); saveCurrency(c) }

  useEffect(() => { fetchMe().then(setAuth); setCurrencyState(loadCurrency()); fetchRates().then(setRates); catalog.load() }, [])
  const userKey = auth.status === 'in' ? auth.user.id : 'guest'
  useEffect(() => {
    if (auth.status !== 'in') return
    setOrders(load(`orders.${userKey}`, [])); setLab(load(`lab.${userKey}`, EMPTY_LAB)); setPromoHistory(load(`promo.${userKey}`, []))
  }, [auth, userKey])
  useEffect(() => { if (auth.status === 'in') save(`orders.${userKey}`, orders) }, [orders, userKey, auth])
  useEffect(() => { if (auth.status === 'in') save(`lab.${userKey}`, lab) }, [lab, userKey, auth])
  useEffect(() => { if (auth.status === 'in') save(`promo.${userKey}`, promoHistory) }, [promoHistory, userKey, auth])

  const user: User | null = auth.status === 'in' ? auth.user : null
  const isAdmin = isAdminUser(user)

  const addXp = useCallback((amount: number) => {
    setLab((prev) => {
      const next = calcLab(prev.xp + amount, prev)
      if (next.level > prev.level) {
        toast(`Новый уровень Skin Lab: ${next.title}!`)
        const ach = [...prev.achievements]
        if (!ach.includes(`Уровень ${next.level}`)) ach.push(`Уровень ${next.level}`)
        return { ...next, achievements: ach }
      }
      return next
    })
  }, [toast])

  const claimDaily = () => {
    setLab((prev) => {
      const today = new Date().toISOString()
      const yesterday = new Date(Date.now() - 86400000).toDateString()
      const last = prev.lastDaily ? new Date(prev.lastDaily).toDateString() : ''
      const streak = last === yesterday ? prev.dailyStreak + 1 : 1
      toast(`+25 XP · серия ${streak} дн.`)
      return calcLab(prev.xp + 25, { ...prev, dailyStreak: streak, lastDaily: today })
    })
  }

  const handleBuy = (item: Item) => {
    if (auth.status !== 'in') { toast('Войдите через Steam, чтобы купить'); return }
    setCheckoutItem(item)
  }

  const confirmPurchase = async () => {
    if (!checkoutItem || auth.status !== 'in') return
    const price = convertUsd(checkoutItem.basePriceUsd ?? 0, currency, rates)
    const orderId = `ord_${Date.now()}_${uid()}`
    const order: Order = {
      order_id: orderId, user_id: auth.user.id, skin_id: checkoutItem.id, skin_name: checkoutItem.name,
      price, currency, payment_status: 'paid', purchased_at: new Date().toISOString(), transaction_id: `tx_${uid()}`,
    }
    setOrders((o) => [order, ...o]); setCheckoutItem(null)
    toast(`Покупка успешна: ${checkoutItem.name}`); addXp(15)
    await emitEvent('order.paid', { order_id: order.order_id, user_id: order.user_id, skin_id: order.skin_id, skin_name: order.skin_name, price: order.price, currency: order.currency, payment_status: order.payment_status, purchased_at: order.purchased_at, transaction_id: order.transaction_id }, order.order_id)
  }

  const redeemPromo = async () => {
    if (auth.status !== 'in') { toast('Войдите, чтобы активировать промокод'); return }
    const code = promoInput.trim()
    if (!code) return
    if (code.toLowerCase() === 'start2027') {
      if (promoHistory.some((p) => p.code.toLowerCase() === 'start2027')) { toast('Промокод уже использован'); return }
      const targetUsd = 45 / rates.UAH
      const entries = await catalog.search({ text: '', category: 'all', weapon: '', rarity: '', min: targetUsd * 0.4, max: targetUsd * 2.2, sort: 'price-asc' })
      const reward = entries[0]?.item
      if (reward) {
        const order: Order = {
          order_id: `promo_${Date.now()}_${uid()}`, user_id: auth.user.id, skin_id: reward.id, skin_name: reward.name,
          price: 0, currency, promo_code: 'Start2027', payment_status: 'paid', purchased_at: new Date().toISOString(),
        }
        setOrders((o) => [order, ...o]); setPromoHistory((h) => [...h, { code: 'Start2027', at: new Date().toISOString() }]); setPromoInput('')
        toast(`Промокод активирован! Скин: ${reward.name}`); addXp(30)
        await emitEvent('promo.redeemed', { code: 'Start2027', user_id: auth.user.id, reward_type: 'skin', reward_value: reward.basePriceUsd, reward_currency: 'USD', redeemed_at: new Date().toISOString() })
      } else toast('Нет подходящего скина для награды')
      return
    }
    toast('Промокод не найден или неактивен')
  }

  if (auth.status === 'loading') return <div className="app-shell" style={{ paddingTop: 80, textAlign: 'center', color: 'var(--text-muted)' }}>Загрузка…</div>

  return (
    <div className="app-shell">
      <Navbar tab={tab} setTab={setTab} currency={currency} setCurrency={setCurrency} user={user} isAdmin={isAdmin} ratesUpdated={rates.updatedAt} />
      {tab === 'home' && <HomePage onShop={() => setTab('shop')} onLab={() => setTab('lab')} />}
      {tab === 'shop' && <ShopPage currency={currency} rates={rates} onBuy={handleBuy} />}
      {tab === 'lab' && <SkinLabPage progress={lab} onClaimDaily={claimDaily} onAddXp={addXp} />}
      {tab === 'profile' && user && (
        <div>
          <div className="card" style={{ padding: 18, marginBottom: 20 }}>
            <h3 style={{ marginBottom: 10 }}>Промокод</h3>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Введите промокод" style={{ flex: 1, minWidth: 160, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 999, padding: '10px 16px' }} />
              <button className="btn btn-primary" onClick={redeemPromo}>Активировать</button>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: 8 }}>Попробуйте <code style={{ color: 'var(--accent-2)' }}>Start2027</code></p>
          </div>
          <ProfilePage user={user} currency={currency} rates={rates} orders={orders} favorites={[]} lab={lab} promoHistory={promoHistory} />
        </div>
      )}
      {tab === 'profile' && !user && <div className="empty"><h3>Войдите через Steam</h3><p>Чтобы открыть личный кабинет</p></div>}
      {tab === 'admin' && isAdmin && <AdminPanel orders={orders} />}
      {tab === 'admin' && !isAdmin && <div className="empty"><h3>Доступ запрещён</h3></div>}
      {checkoutItem && (
        <div className="modal-backdrop" onClick={() => setCheckoutItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Подтверждение покупки</h2>
            <p>{checkoutItem.name}</p>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, margin: '12px 0 20px' }}>{formatMoney(convertUsd(checkoutItem.basePriceUsd ?? 0, currency, rates), currency)}</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: 16 }}>Демо-режим: заказ записывается и отправляется в n8n. Подключите платёжный шлюз для боевых платежей.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={confirmPurchase}>Подтвердить</button>
              <button className="btn btn-ghost" onClick={() => setCheckoutItem(null)}>Отмена</button>
            </div>
          </div>
        </div>
      )}
      <div className="toasts">{toasts.map((t) => <div key={t.id} className="toast">{t.m}</div>)}</div>
    </div>
  )
}

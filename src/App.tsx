import { useCallback, useEffect, useState } from 'react'
import { Navbar, type Tab } from './components/Navbar'
import { HomePage } from './components/HomePage'
import { SkinLabPage } from './components/SkinLabPage'
import { ProfilePage } from './components/ProfilePage'
import { AdminPanel } from './components/AdminPanel'
import { CasesPage, type CaseWin } from './components/CasesPage'
import { ContractsPage } from './components/ContractsPage'
import { InventoryPage } from './components/InventoryPage'
import { UpgradesPage } from './components/UpgradesPage'
import { TopUpModal } from './components/TopUpModal'
import { fetchMe, emitEvent, isAdminUser, type AuthState, type User } from './lib/auth'
import { setAdminEdge } from './lib/odds'
import { load, save, money, usdToDp, setUsdRate } from './lib/storage'
import { fetchRates } from './services/currency'
import { catalog } from './services/itemCatalog'
import { usdOf, withPrice } from './services/pricing'
import type { Entry, Item, LabProgress, Order, Rates } from './services/types'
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
  const [tab, setTab] = useState<Tab>('upgrades')
  const [rates, setRates] = useState<Rates>({ UAH: 41.5, RUB: 97, USD: 1, updatedAt: new Date().toISOString(), source: 'init' })
  const [orders, setOrders] = useState<Order[]>([])
  const [lab, setLab] = useState<LabProgress>(EMPTY_LAB)
  const [promoHistory, setPromoHistory] = useState<{ code: string; at: string }[]>([])
  const [toasts, setToasts] = useState<{ id: string; m: string }[]>([])
  const [promoInput, setPromoInput] = useState('')

  // ===== Игровая экономика: баланс DP + инвентарь =====
  const [serverBal, setServerBal] = useState<number | null>(null)
  const [guestBal, setGuestBal] = useState<number>(() => load('bal.guest', 0))
  const [inventory, setInventory] = useState<Entry[]>([])
  const [topUp, setTopUp] = useState(false)

  const toast = useCallback((m: string) => {
    const id = uid(); setToasts((t) => [...t, { id, m }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])
  useEffect(() => {
    fetchMe().then((s) => { setAuth(s); if (s.status === 'in') setServerBal(s.balance ?? 0) })
    fetchRates().then((r) => { setRates(r); setUsdRate(r.UAH) })
    catalog.load()
  }, [])

  // Edge апгрейдера: глобальный для всех, персональный — для залогиненного по SteamID
  useEffect(() => {
    const uid = auth.status === 'in' ? auth.user.id : ''
    fetch(`/api/auth?a=odds${uid ? `&u=${uid}` : ''}`)
      .then((r) => r.json())
      .then((j) => { if (typeof j?.edge === 'number') setAdminEdge(j.edge) })
      .catch(() => {})
  }, [auth])
  const userKey = auth.status === 'in' ? auth.user.id : 'guest'
  useEffect(() => {
    if (auth.status !== 'in') return
    setOrders(load(`orders.${userKey}`, [])); setLab(load(`lab.${userKey}`, EMPTY_LAB)); setPromoHistory(load(`promo.${userKey}`, []))
  }, [auth, userKey])
  useEffect(() => { setInventory(load(`inv.${userKey}`, [])) }, [userKey, auth.status])
  useEffect(() => { save(`inv.${userKey}`, inventory) }, [inventory, userKey, auth.status])
  useEffect(() => { if (auth.status === 'in') save(`orders.${userKey}`, orders) }, [orders, userKey, auth])
  useEffect(() => { if (auth.status === 'in') save(`lab.${userKey}`, lab) }, [lab, userKey, auth])
  useEffect(() => { if (auth.status === 'in') save(`promo.${userKey}`, promoHistory) }, [promoHistory, userKey, auth])
  useEffect(() => { if (auth.status === 'in' && serverBal != null) save(`bal.${userKey}`, serverBal) }, [serverBal, userKey, auth.status])

  const user: User | null = auth.status === 'in' ? auth.user : null
  const isAdmin = isAdminUser(user)
  const balance = auth.status === 'in' ? (serverBal ?? 0) : guestBal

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

  /** Изменение баланса DP: сервер (Redis) для залогиненных, localStorage для гостей. */
  const changeBalance = useCallback(async (amount: number): Promise<boolean> => {
    if (!Number.isFinite(amount) || amount === 0) return true
    if (auth.status === 'in') {
      try {
        const r = await fetch('/api/auth?a=delta', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ amount }),
        })
        const j = (await r.json().catch(() => ({}))) as { balance?: number }
        if (typeof j.balance === 'number') { setServerBal(j.balance); return true }
        return false
      } catch {
        return false
      }
    }
    if (guestBal + amount < -0.001) return false
    const next = Math.max(0, Math.round((guestBal + amount) * 100) / 100)
    setGuestBal(next)
    save('bal.guest', next)
    return true
  }, [auth.status, guestBal])

  // ===== Инвентарь =====
  const addEntry = useCallback((item: Item): string => {
    const id = uid()
    setInventory((inv) => [...inv, { item: withPrice(item), uid: id }])
    return id
  }, [])
  const handleAddItem = useCallback((itemId: string, _price?: number, item?: Item) => {
    if (item) return addEntry(item)
    void catalog.byId(itemId).then((it) => it && addEntry(it))
    return ''
  }, [addEntry])
  const removeItems = useCallback((uids: string[]) => {
    setInventory((inv) => inv.filter((e) => !e.uid || !uids.includes(e.uid)))
  }, [])
  const sellOne = useCallback((u: string) => {
    const e = inventory.find((x) => x.uid === u)
    if (!e?.uid) return
    const p = usdOf(e.item)
    void changeBalance(usdToDp(p ?? 0)).then((ok) => {
      if (ok) removeItems([u])
      else toast('Не удалось зачислить DP')
    })
  }, [inventory, changeBalance, removeItems, toast])
  const sellAll = useCallback(() => {
    const totalUsd = inventory.reduce((s, e) => s + (usdOf(e.item) ?? 0), 0)
    if (totalUsd <= 0) { toast('Нечего продавать'); return }
    void changeBalance(usdToDp(totalUsd)).then((ok) => {
      if (ok) { setInventory([]); toast(`Продано всё за ${money(usdToDp(totalUsd))}`) }
      else toast('Не удалось зачислить DP')
    })
  }, [inventory, changeBalance, toast])

  const handleCaseWin = useCallback((_w: CaseWin) => { addXp(15) }, [addXp])

  const redeemPromo = async () => {
    if (auth.status !== 'in') { toast('Войдите, чтобы активировать промокод'); return }
    const code = promoInput.trim()
    if (!code) return
    try {
      const r = await fetch('/api/auth?a=promo_redeem', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code }),
      })
      const j = await r.json().catch(() => ({}))
      if (!j.ok || !j.reward) { toast(j.message || 'Промокод не найден или исчерпан'); return }

      const rw = j.reward as { type: 'dp' | 'skin'; amount?: number; usd?: number }
      const upper = code.toUpperCase()
      setPromoHistory((h) => [...h, { code: upper, at: new Date().toISOString() }])
      setPromoInput('')

      if (rw.type === 'dp' && typeof rw.amount === 'number') {
        if (typeof j.balance === 'number') setServerBal(j.balance)
        toast(`Промокод активирован: +${money(rw.amount)}`)
        addXp(30)
        return
      }

      // Награда-скин: предмет ~на указанную USD-стоимость
      const usd = rw.usd ?? 0
      const entries = await catalog.search({ text: '', category: 'all', weapon: '', rarity: '', wear: '', special: 'all', min: usd * 0.4, max: usd * 2.2, sort: 'price-asc' })
      const reward = entries[0]?.item
      if (reward) {
        const order: Order = {
          order_id: `promo_${Date.now()}_${uid()}`, user_id: auth.user.id, skin_id: reward.id, skin_name: reward.name,
          price: 0, currency: 'USD', promo_code: upper, payment_status: 'paid', purchased_at: new Date().toISOString(),
        }
        setOrders((o) => [order, ...o])
        addEntry(reward)
        toast(`Промокод активирован! Скин: ${reward.name}`)
        addXp(30)
        await emitEvent('promo.redeemed', { code: upper, user_id: auth.user.id, reward_type: 'skin', reward_value: reward.basePriceUsd, reward_currency: 'USD', redeemed_at: new Date().toISOString() })
      } else toast('Промокод активирован, но нет подходящего скина')
    } catch {
      toast('Ошибка активации промокода')
    }
  }

  if (auth.status === 'loading') return <div className="app-shell" style={{ paddingTop: 80, textAlign: 'center', color: 'var(--text-muted)' }}>Загрузка…</div>

  return (
    <div className="app-shell">
      <Navbar tab={tab} setTab={setTab} user={user} isAdmin={isAdmin} balance={balance} onTopUp={() => setTopUp(true)} />
      {tab === 'home' && <HomePage onUpgrade={() => setTab('upgrades')} onCases={() => setTab('cases')} />}
      {tab === 'cases' && <CasesPage balance={balance} userKey={userKey} onSpend={changeBalance} onAddItem={handleAddItem} onSell={sellOne} onWin={handleCaseWin} onToast={toast} />}
      {tab === 'upgrades' && (
        <UpgradesPage
          inventory={inventory}
          balance={balance}
          userKey={userKey}
          onRemoveItems={removeItems}
          onAddItems={(items) => items.forEach(addEntry)}
          onSpend={changeBalance}
          onToast={toast}
          onTopUp={() => setTopUp(true)}
        />
      )}
      {tab === 'contracts' && (
        <ContractsPage
          inventory={inventory}
          onRemoveItems={removeItems}
          onAddItem={(id) => { void catalog.byId(id).then((it) => it && addEntry(it)) }}
          onContract={() => addXp(25)}
          onToast={toast}
        />
      )}
      {tab === 'inventory' && <InventoryPage inventory={inventory} onSell={sellOne} onSellAll={sellAll} onToast={toast} />}
      {tab === 'lab' && <SkinLabPage progress={lab} onClaimDaily={claimDaily} onAddXp={addXp} />}
      {tab === 'profile' && user && (
        <div>
          <div className="card" style={{ padding: 18, marginBottom: 20 }}>
            <h3 style={{ marginBottom: 10 }}>Промокод</h3>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Введите промокод" style={{ flex: 1, minWidth: 160, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 999, padding: '10px 16px' }} />
              <button className="btn btn-primary" onClick={redeemPromo}>Активировать</button>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: 8 }}>Промокоды создаёт администрация в админ-панели</p>
          </div>
          <ProfilePage user={user} currency="USD" rates={rates} orders={orders} favorites={[]} lab={lab} promoHistory={promoHistory} />
        </div>
      )}
      {tab === 'profile' && !user && <div className="empty"><h3>Войдите через Steam</h3><p>Чтобы открыть личный кабинет</p></div>}
      {tab === 'admin' && isAdmin && <AdminPanel orders={orders} />}
      {tab === 'admin' && !isAdmin && <div className="empty"><h3>Доступ запрещён</h3></div>}
      {topUp && <TopUpModal onClose={() => setTopUp(false)} />}
      <div className="toasts">{toasts.map((t) => <div key={t.id} className="toast">{t.m}</div>)}</div>
    </div>
  )
}

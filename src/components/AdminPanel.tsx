import { useCallback, useEffect, useState } from 'react'
import type { Order } from '../services/types'

interface Props { orders: Order[] }

interface Promo {
  code: string; type: 'dp' | 'skin'; amount: number; maxUses: number; perUser: number
  active: boolean; used: number; createdAt?: string
}

const api = (action: string, body?: Record<string, unknown>) =>
  fetch(`/api/auth?a=${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body ?? {}),
  }).then((r) => r.json())

const get = (qs: string) =>
  fetch(`/api/auth?${qs}`, { credentials: 'include' }).then((r) => r.json())

export function AdminPanel({ orders }: Props) {
  const [msg, setMsg] = useState('')
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000) }

  // ===== Шансы =====
  const [edgePct, setEdgePct] = useState('2')
  const [userId, setUserId] = useState('')
  const [userEdgePct, setUserEdgePct] = useState('')

  // ===== Промокоды =====
  const [promos, setPromos] = useState<Promo[]>([])
  const [pCode, setPCode] = useState('')
  const [pType, setPType] = useState<'dp' | 'skin'>('dp')
  const [pAmount, setPAmount] = useState('1000')
  const [pMax, setPMax] = useState('100')
  const [pPer, setPPer] = useState('1')

  // ===== Выдача DP =====
  const [cSteam, setCSteam] = useState('')
  const [cAmount, setCAmount] = useState('')
  const [cBal, setCBal] = useState<number | null>(null)

  const loadPromos = useCallback(() => {
    get('a=promos').then((j) => { if (j.promos) setPromos(j.promos) }).catch(() => {})
  }, [])

  useEffect(() => {
    get('a=odds').then((j) => { if (typeof j.edge === 'number') setEdgePct(String(Math.round(j.edge * 10000) / 100)) }).catch(() => {})
    loadPromos()
  }, [loadPromos])

  const saveEdge = async () => {
    const edge = Number(edgePct) / 100
    const j = await api('odds_set', { edge })
    flash(j.ok ? `Edge сохранён: ${edgePct}%` : j.message || 'Ошибка')
  }
  const saveUserEdge = async () => {
    const j = await api('odds_user', { steamId: userId.trim(), edge: userEdgePct === '' ? null : Number(userEdgePct) / 100 })
    flash(j.ok ? (j.edge == null ? `Персональный edge для ${userId} сброшен` : `Edge ${userId}: ${userEdgePct}%`) : j.message || 'Ошибка')
  }

  const createPromo = async () => {
    const j = await api('promo_create', {
      code: pCode, type: pType, amount: Number(pAmount), maxUses: Number(pMax), perUser: Number(pPer),
    })
    flash(j.ok ? `Промокод ${j.promo.code} создан` : j.message || 'Ошибка')
    if (j.ok) { setPCode(''); loadPromos() }
  }
  const togglePromo = async (code: string) => {
    const j = await api('promo_toggle', { code })
    if (j.ok) loadPromos(); else flash(j.message || 'Ошибка')
  }
  const deletePromo = async (code: string) => {
    if (!confirm(`Удалить промокод ${code}?`)) return
    const j = await api('promo_delete', { code })
    if (j.ok) loadPromos(); else flash(j.message || 'Ошибка')
  }

  const checkBal = async () => {
    const j = await api('balance', { steamId: cSteam.trim() })
    setCBal(typeof j.balance === 'number' ? j.balance : null)
    if (j.error) flash(j.message || 'Ошибка')
  }
  const credit = async () => {
    const j = await api('credit', { steamId: cSteam.trim(), amount: Number(cAmount) })
    flash(j.ok !== false && j.balance != null ? `Зачислено. Баланс: ${j.balance} DP` : j.message || 'Ошибка')
    if (typeof j.balance === 'number') setCBal(j.balance)
  }

  const paid = orders.filter((o) => o.payment_status === 'paid')
  const inp = { background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 999, padding: '9px 14px', fontSize: '.88rem', outline: 'none' } as const

  return (
    <div>
      <h2 className="section-title">Админ-панель</h2>
      {msg && <div className="card" style={{ padding: '10px 16px', marginBottom: 16, borderColor: 'rgba(163,230,53,.4)', color: '#d9f99d', fontSize: '.88rem' }}>{msg}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="card" style={{ padding: 18 }}><div style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>Заказов</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{orders.length}</div></div>
        <div className="card" style={{ padding: 18 }}><div style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>Оплаченных</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{paid.length}</div></div>
        <div className="card" style={{ padding: 18 }}><div style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>Промокодов</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{promos.length}</div></div>
      </div>

      {/* ===== ШАНСЫ ===== */}
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginBottom: 4 }}>Шансы апгрейдера</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '.85rem', marginBottom: 14 }}>
          Edge — доля, которую забирает сайт из шанса победы. 2% = стандарт, 0% = честные шансы, 50% = почти всегда мимо.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
          <span style={{ fontSize: '.88rem', color: 'var(--text-muted)' }}>Глобальный edge, %:</span>
          <input style={{ ...inp, width: 90 }} value={edgePct} onChange={(e) => setEdgePct(e.target.value)} inputMode="decimal" />
          <button className="btn btn-primary btn-sm" onClick={saveEdge}>Сохранить</button>
        </div>
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
          <p style={{ fontSize: '.85rem', color: 'var(--text-muted)', marginBottom: 10 }}><b style={{ color: 'var(--text)' }}>Персональный edge</b> — для конкретного игрока (перекрывает глобальный). Пустое поле = сброс.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input style={{ ...inp, width: 190 }} placeholder="Steam ID (17 цифр)" value={userId} onChange={(e) => setUserId(e.target.value)} />
            <input style={{ ...inp, width: 90 }} placeholder="edge %" value={userEdgePct} onChange={(e) => setUserEdgePct(e.target.value)} inputMode="decimal" />
            <button className="btn btn-primary btn-sm" onClick={saveUserEdge}>Применить</button>
          </div>
        </div>
      </div>

      {/* ===== ПРОМОКОДЫ ===== */}
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginBottom: 14 }}>Промокоды</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
          <input style={{ ...inp, width: 160, textTransform: 'uppercase' }} placeholder="КОД" value={pCode} onChange={(e) => setPCode(e.target.value.toUpperCase())} />
          <select style={inp} value={pType} onChange={(e) => setPType(e.target.value as 'dp' | 'skin')}>
            <option value="dp">DP</option>
            <option value="skin">Скин (~$)</option>
          </select>
          <input style={{ ...inp, width: 110 }} placeholder={pType === 'dp' ? 'Сумма DP' : 'Цена ~$'} value={pAmount} onChange={(e) => setPAmount(e.target.value)} inputMode="decimal" />
          <input style={{ ...inp, width: 110 }} placeholder="Макс. активаций" value={pMax} onChange={(e) => setPMax(e.target.value)} inputMode="numeric" />
          <input style={{ ...inp, width: 110 }} placeholder="На игрока" value={pPer} onChange={(e) => setPPer(e.target.value)} inputMode="numeric" />
          <button className="btn btn-primary btn-sm" onClick={createPromo}>Создать</button>
        </div>
        {promos.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: '.88rem' }}>Промокодов пока нет</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.85rem' }}>
              <thead><tr style={{ textAlign: 'left', color: 'var(--text-dim)' }}>
                <th style={{ padding: '8px 6px' }}>Код</th><th style={{ padding: '8px 6px' }}>Награда</th>
                <th style={{ padding: '8px 6px' }}>Использовано</th><th style={{ padding: '8px 6px' }}>На игрока</th>
                <th style={{ padding: '8px 6px' }}>Статус</th><th style={{ padding: '8px 6px' }}></th>
              </tr></thead>
              <tbody>{promos.map((p) => (
                <tr key={p.code} style={{ borderTop: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px 6px', fontWeight: 700, fontFamily: 'var(--mono)' }}>{p.code}</td>
                  <td style={{ padding: '8px 6px' }}>{p.type === 'dp' ? `${p.amount.toLocaleString('ru-RU')} DP` : `Скин ~$${p.amount}`}</td>
                  <td style={{ padding: '8px 6px' }}>{p.used}/{p.maxUses}</td>
                  <td style={{ padding: '8px 6px' }}>{p.perUser}</td>
                  <td style={{ padding: '8px 6px' }}>
                    <span style={{ color: p.active ? '#d9f99d' : 'var(--text-dim)', fontWeight: 600 }}>{p.active ? 'активен' : 'выкл'}</span>
                  </td>
                  <td style={{ padding: '8px 6px', whiteSpace: 'nowrap' }}>
                    <button className="btn ghost btn-sm" style={{ marginRight: 6 }} onClick={() => togglePromo(p.code)}>{p.active ? 'Выключить' : 'Включить'}</button>
                    <button className="btn ghost danger btn-sm" onClick={() => deletePromo(p.code)}>Удалить</button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>

      {/* ===== ВЫДАЧА DP ===== */}
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginBottom: 14 }}>Выдать DP игроку</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input style={{ ...inp, width: 190 }} placeholder="Steam ID (17 цифр)" value={cSteam} onChange={(e) => setCSteam(e.target.value)} />
          <input style={{ ...inp, width: 130 }} placeholder="Сумма DP (+/-)" value={cAmount} onChange={(e) => setCAmount(e.target.value)} inputMode="decimal" />
          <button className="btn ghost btn-sm" onClick={checkBal}>Баланс</button>
          <button className="btn btn-primary btn-sm" onClick={credit}>Зачислить</button>
          {cBal != null && <span style={{ fontSize: '.85rem', color: '#d9f99d' }}>Баланс: {cBal.toLocaleString('ru-RU')} DP</span>}
        </div>
      </div>

      {/* ===== ЗАКАЗЫ ===== */}
      <div className="card" style={{ padding: 20 }}>
        <h3 style={{ marginBottom: 12 }}>Последние заказы</h3>
        {orders.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Нет заказов</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead><tr style={{ textAlign: 'left', color: 'var(--text-dim)' }}><th style={{ padding: '8px 6px' }}>ID</th><th style={{ padding: '8px 6px' }}>Скин</th><th style={{ padding: '8px 6px' }}>Цена</th><th style={{ padding: '8px 6px' }}>Статус</th></tr></thead>
              <tbody>{orders.slice(0, 30).map((o) => (
                <tr key={o.order_id} style={{ borderTop: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px 6px', fontFamily: 'var(--mono)', fontSize: '0.75rem' }}>{o.order_id.slice(0, 10)}</td>
                  <td style={{ padding: '8px 6px' }}>{o.skin_name}</td>
                  <td style={{ padding: '8px 6px' }}>{o.price} {o.currency}</td>
                  <td style={{ padding: '8px 6px' }}>{o.payment_status}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

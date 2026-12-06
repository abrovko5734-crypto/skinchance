import type { Currency, Item, LabProgress, Order, Rates } from '../services/types'
import type { User } from '../lib/auth'
import { formatMoney } from '../services/currency'

interface Props { user: User; currency: Currency; rates: Rates; orders: Order[]; favorites: Item[]; lab: LabProgress; promoHistory: { code: string; at: string }[] }

export function ProfilePage({ user, currency, rates, orders, favorites, lab, promoHistory }: Props) {
  return (
    <div className="profile-grid">
      <div className="card" style={{ padding: 22, height: 'fit-content' }}>
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          {user.avatar ? <img src={user.avatar} alt="" style={{ width: 80, height: 80, borderRadius: '50%', margin: '0 auto 12px', border: '2px solid var(--border-strong)' }} /> : (
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--accent)', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700 }}>{user.name[0]}</div>
          )}
          <h2 style={{ fontSize: '1.15rem' }}>{user.name}</h2>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>{user.id}</div>
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          <div style={{ marginBottom: 6 }}>Skin Lab: <strong style={{ color: 'var(--text)' }}>{lab.title}</strong> (ур. {lab.level})</div>
          <div>Заказов: <strong style={{ color: 'var(--text)' }}>{orders.length}</strong></div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <section className="card" style={{ padding: 20 }}>
          <h3 className="section-title" style={{ fontSize: '1.1rem' }}>История покупок</h3>
          {orders.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Покупок пока нет</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {orders.slice(0, 20).map((o) => (
                <div key={o.order_id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '0.9rem' }}>
                  <div><div style={{ fontWeight: 600 }}>{o.skin_name}</div><div style={{ color: 'var(--text-dim)', fontSize: '0.78rem' }}>{new Date(o.purchased_at).toLocaleString('ru-RU')} · {o.payment_status}</div></div>
                  <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatMoney(o.price, o.currency)}</div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="card" style={{ padding: 20 }}>
          <h3 className="section-title" style={{ fontSize: '1.1rem' }}>Промокоды</h3>
          {promoHistory.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Активаций нет</p> : promoHistory.map((p, i) => (
            <div key={i} style={{ fontSize: '0.9rem', marginBottom: 6 }}>
              <code style={{ fontFamily: 'var(--mono)', color: 'var(--accent-2)' }}>{p.code}</code>
              <span style={{ color: 'var(--text-dim)', marginLeft: 10 }}>{new Date(p.at).toLocaleString('ru-RU')}</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}

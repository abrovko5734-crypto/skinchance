import type { Order } from '../services/types'
interface Props { orders: Order[] }
export function AdminPanel({ orders }: Props) {
  const paid = orders.filter((o) => o.payment_status === 'paid')
  return (
    <div>
      <h2 className="section-title">Админ-панель</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: '0.95rem' }}>
        Управление промокодами и каталогом — через Google Sheets + n8n. Здесь быстрый обзор.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14, marginBottom: 28 }}>
        <div className="card" style={{ padding: 18 }}><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Заказов</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{orders.length}</div></div>
        <div className="card" style={{ padding: 18 }}><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Оплаченных</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{paid.length}</div></div>
      </div>
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ marginBottom: 10 }}>Промокод Start2027</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Награда: бесплатный скин. Лимиты и статус — в Google Sheets (PromoCodes).</p>
      </div>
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

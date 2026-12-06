import type { Currency } from '../services/types'
import { getCurrencyLabel } from '../services/currency'
import type { User } from '../lib/auth'
import { loginUrl, logout } from '../lib/auth'

export type Tab = 'home' | 'shop' | 'lab' | 'profile' | 'admin'

interface Props {
  tab: Tab; setTab: (t: Tab) => void; currency: Currency; setCurrency: (c: Currency) => void
  user: User | null; isAdmin: boolean; ratesUpdated?: string
}

export function Navbar({ tab, setTab, currency, setCurrency, user, isAdmin, ratesUpdated }: Props) {
  const links: { id: Tab; label: string }[] = [
    { id: 'home', label: 'Главная' }, { id: 'shop', label: 'Каталог' },
    { id: 'lab', label: 'Skin Lab' }, { id: 'profile', label: 'Кабинет' },
  ]
  if (isAdmin) links.push({ id: 'admin', label: 'Админ' })
  return (
    <header className="nav">
      <div className="nav-inner">
        <div className="nav-logo" onClick={() => setTab('home')}>
          <img src="/logo.png" alt="SkinChance" /><span>SkinChance</span>
        </div>
        <nav className="nav-links">
          {links.map((l) => (
            <button key={l.id} className={`nav-link ${tab === l.id ? 'active' : ''}`} onClick={() => setTab(l.id)}>{l.label}</button>
          ))}
        </nav>
        <div className="nav-actions">
          <select className="currency-select" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} title={ratesUpdated ? `Курс: ${ratesUpdated}` : undefined}>
            <option value="UAH">{getCurrencyLabel('UAH')}</option>
            <option value="RUB">{getCurrencyLabel('RUB')}</option>
            <option value="USD">{getCurrencyLabel('USD')}</option>
          </select>
          {user ? (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setTab('profile')}>{user.name}</button>
              <button className="btn btn-ghost btn-sm" onClick={async () => { await logout(); location.reload() }}>Выйти</button>
            </>
          ) : (
            <a className="btn btn-primary btn-sm" href={loginUrl()}>Войти через Steam</a>
          )}
        </div>
      </div>
    </header>
  )
}

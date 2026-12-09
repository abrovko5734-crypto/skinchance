import type { User } from '../lib/auth'
import { money } from '../lib/storage'
import { loginUrl, logout } from '../lib/auth'

export type Tab = 'home' | 'upgrades' | 'cases' | 'contracts' | 'inventory' | 'lab' | 'profile' | 'admin'

interface Props {
  tab: Tab; setTab: (t: Tab) => void
  user: User | null; isAdmin: boolean
  balance?: number; onTopUp?: () => void
}

export function Navbar({ tab, setTab, user, isAdmin, balance = 0, onTopUp }: Props) {
  const links: { id: Tab; label: string }[] = [
    { id: 'upgrades', label: 'Апгрейд' }, { id: 'cases', label: 'Кейсы' },
    { id: 'contracts', label: 'Контракты' }, { id: 'inventory', label: 'Инвентарь' },
    { id: 'lab', label: 'Skin Lab' }, { id: 'profile', label: 'Кабинет' },
  ]
  if (isAdmin) links.push({ id: 'admin', label: 'Админ' })
  return (
    <header className="nav">
      <div className="nav-inner">
        <div className="nav-logo" onClick={() => setTab('home')}>
          <img src="/logo.png" alt="SkinChance" />
        </div>
        <nav className="nav-links">
          {links.map((l) => (
            <button key={l.id} className={`nav-link ${tab === l.id ? 'active' : ''}`} onClick={() => setTab(l.id)}>{l.label}</button>
          ))}
        </nav>
        <div className="nav-actions">
          {onTopUp && (
            <button className="balance-chip" onClick={onTopUp} title="Баланс DP — нажмите чтобы пополнить">
              {money(balance)}
            </button>
          )}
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

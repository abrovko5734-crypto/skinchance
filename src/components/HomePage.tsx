import { motion } from 'framer-motion'
interface Props { onShop: () => void; onLab: () => void }
export function HomePage({ onShop, onLab }: Props) {
  return (
    <div>
      <section className="hero">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          Factory New. Только лучшее.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
          Премиальный каталог FN-скинов CS2 с реальными ценами в UAH, RUB и USD. Skin Lab, промокоды и прозрачная экономика.
        </motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
          <button className="btn btn-primary" onClick={onShop}>Открыть каталог</button>
          <button className="btn btn-ghost" onClick={onLab}>Войти в Skin Lab</button>
        </motion.div>
      </section>
      <section style={{ marginTop: 40 }}>
        <h2 className="section-title">Почему SkinChance</h2>
        <div className="skin-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {[
            { title: 'Только Factory New', desc: 'Никаких MW / FT / BS. Только идеальное состояние.', icon: '✦' },
            { title: 'Реальные валюты', desc: 'UAH, RUB, USD. Курсы обновляются автоматически.', icon: '₴' },
            { title: 'Skin Lab', desc: 'Коллекции, уровни, достижения и ежедневные активности.', icon: '⚗' },
            { title: 'Промокоды', desc: 'Гибкая система наград. Управление через Google Sheets.', icon: '🎁' },
          ].map((f, i) => (
            <motion.div key={f.title} className="card" style={{ padding: 22 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i + 0.3 }}>
              <div style={{ fontSize: '1.6rem', marginBottom: 10 }}>{f.icon}</div>
              <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>{f.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.45 }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  )
}

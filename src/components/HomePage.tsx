import { motion } from 'framer-motion'
interface Props { onUpgrade: () => void; onCases: () => void }
export function HomePage({ onUpgrade, onCases }: Props) {
  return (
    <div>
      <section className="hero">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          Апгрейд скинов. Чистый риск.
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
          Ставь скины и DP против более дорогой цели. Clover x2 удваивает приз. Кейсы, контракты и инвентарь — всё за DP.
        </motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
          <button className="btn btn-primary" onClick={onUpgrade}>Играть в апгрейдер</button>
          <button className="btn btn-ghost" onClick={onCases}>Открыть кейсы</button>
        </motion.div>
      </section>
      <section style={{ marginTop: 40 }}>
        <h2 className="section-title">Как это работает</h2>
        <div className="skin-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {[
            { title: 'Апгрейдер', desc: 'Ставка из предметов и DP. Шанс виден до броска. Clover x2 — бонусное колесо.', icon: '↗' },
            { title: 'Кейсы', desc: 'Открывай кейсы за DP и собирай инвентарь для следующих ставок.', icon: '▣' },
            { title: 'Контракты', desc: 'Объединяй предметы в более ценные. Быстрый способ апгрейда без риска.', icon: '⇄' },
            { title: 'Честная механика', desc: 'Шанс считается из реальных цен. Проигрыш сжигает ставку — как и положено.', icon: '✦' },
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

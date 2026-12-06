import { useMemo } from 'react'
import { motion } from 'framer-motion'
import type { LabProgress } from '../services/types'
import { LAB_LEVELS } from '../services/types'

interface Props { progress: LabProgress; onClaimDaily: () => void; onAddXp: (amount: number) => void }

export function SkinLabPage({ progress, onClaimDaily, onAddXp }: Props) {
  const levelInfo = LAB_LEVELS.find((l) => l.level === progress.level) || LAB_LEVELS[0]
  const next = LAB_LEVELS.find((l) => l.level === progress.level + 1)
  const pct = next ? Math.min(100, ((progress.xp - levelInfo.xp) / (next.xp - levelInfo.xp)) * 100) : 100
  const canDaily = useMemo(() => {
    if (!progress.lastDaily) return true
    return new Date(progress.lastDaily).toDateString() !== new Date().toDateString()
  }, [progress.lastDaily])

  return (
    <div>
      <div className="lab-hero">
        <div className="lab-level">
          <div className="lab-level-badge">{progress.level}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 2 }}>Уровень лаборатории</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 8 }}>{progress.title}</div>
            <div className="lab-xp-bar"><motion.div className="lab-xp-fill" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} /></div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: 6 }}>
              {progress.xp} XP{next ? ` · до следующего уровня ${next.xp - progress.xp} XP` : ' · максимальный уровень'}
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16, marginBottom: 28 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ marginBottom: 8 }}>Ежедневная активность</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 14 }}>Заходите каждый день, чтобы получать опыт и поддерживать серию.</p>
          <div style={{ marginBottom: 12, fontSize: '0.9rem' }}>Серия: <strong>{progress.dailyStreak}</strong> дн.</div>
          <button className="btn btn-primary" disabled={!canDaily} onClick={onClaimDaily}>{canDaily ? 'Получить +25 XP' : 'Уже получено сегодня'}</button>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ marginBottom: 8 }}>Исследования</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 14 }}>Изучайте скины и собирайте коллекции. Активность даёт XP.</p>
          <button className="btn btn-ghost" onClick={() => onAddXp(10)}>Симулировать (+10 XP)</button>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ marginBottom: 8 }}>Достижения</h3>
          {progress.achievements.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Пока нет достижений</p> : (
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {progress.achievements.map((a) => <li key={a} style={{ fontSize: '0.9rem' }}>🏅 {a}</li>)}
            </ul>
          )}
        </div>
      </div>
      <h2 className="section-title">Уровни лаборатории</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {LAB_LEVELS.map((l) => (
          <div key={l.level} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14, opacity: progress.level >= l.level ? 1 : 0.5, borderColor: progress.level === l.level ? 'rgba(124,92,255,0.4)' : undefined }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: progress.level >= l.level ? 'linear-gradient(135deg, #7c5cff, #00d4aa)' : 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{l.level}</div>
            <div><div style={{ fontWeight: 600 }}>{l.title}</div><div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{l.xp} XP</div></div>
          </div>
        ))}
      </div>
    </div>
  )
}

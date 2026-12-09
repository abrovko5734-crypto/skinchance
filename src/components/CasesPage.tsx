import { useEffect, useMemo, useState } from 'react'
import { CASES, CASE_CAT_LABEL, CASE_CAT_ORDER, dropToItem, type GameCase, type CaseCat } from '../services/cases'
import { resolveCase, pickWeighted, casePriceDp, type WeightedItem } from '../services/caseResolver'
import { money, moneyDpUsd, load, save } from '../lib/storage'
import { sound } from '../lib/sound'
import { rarityColor, type Item } from '../services/types'
import { tablePriceUsd, rarityPriceUsd } from '../services/priceTable'
import { CaseRoulette } from './CaseRoulette'
import { Icon } from './ui'

export interface CaseWin {
  id: string
  caseName: string
  itemName: string
  image: string | null
  price: number | null
  at: number
}

interface Props {
  balance: number
  userKey: string
  onSpend: (amount: number) => Promise<boolean>
  onAddItem: (itemId: string, price?: number, item?: Item) => string
  onSell: (uid: string, priceUsd: number) => void
  onWin: (w: CaseWin) => void
  onToast: (m: string) => void
  openCaseId?: string | null
  onOpenCaseHandled?: () => void
}

type SortMode = 'default' | 'price-asc' | 'price-desc' | 'name'
const FREE_COOLDOWN = 20 * 3600 * 1000 // бесплатный кейс раз в 20 часов

export function CasesPage({ balance, userKey, onSpend, onAddItem, onSell, onWin, onToast, openCaseId, onOpenCaseHandled }: Props) {
  const [selected, setSelected] = useState<GameCase | null>(null)
  const [resolved, setResolved] = useState<WeightedItem[] | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [roulette, setRoulette] = useState<{ c: GameCase; drops: WeightedItem[]; winner: Item; jackpot: boolean; price: number; free: boolean } | null>(null)
  const [filter, setFilter] = useState<CaseCat | 'all'>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortMode>('default')
  const [opens, setOpens] = useState<Record<string, number>>(() => load(`caseopens.${userKey}`, {}))
  const [freeAt, setFreeAt] = useState<number>(() => load(`freecase.${userKey}`, 0))

  useEffect(() => { setOpens(load(`caseopens.${userKey}`, {})); setFreeAt(load(`freecase.${userKey}`, 0)) }, [userKey])
  useEffect(() => { save(`caseopens.${userKey}`, opens) }, [opens, userKey])
  useEffect(() => { save(`freecase.${userKey}`, freeAt) }, [freeAt, userKey])

  const freeAvailable = Date.now() - freeAt > FREE_COOLDOWN
  // Бесплатный кейс — самый дешёвый из всех
  const freeCaseId = useMemo(
    () => CASES.reduce((a, b) => (casePriceDp(a) <= casePriceDp(b) ? a : b)).id,
    [],
  )

  // Топ-дроп каждого кейса (по табличной/оценочной USD-цене)
  const topDrops = useMemo(() => {
    const m = new Map<string, { name: string; usd: number }>()
    for (const c of CASES) {
      let best: { name: string; usd: number } | null = null
      for (const d of c.drops) {
        const it = dropToItem(d)
        const usd = tablePriceUsd(it) ?? rarityPriceUsd(it) ?? 0
        if (!best || usd > best.usd) best = { name: it.name.replace(/\s*\([^)]*\)\s*$/, ''), usd }
      }
      if (best) m.set(c.id, best)
    }
    return m
  }, [])

  // Глубокая ссылка с главной страницы — открыть конкретный кейс
  useEffect(() => {
    if (!openCaseId) return
    const c = CASES.find((x) => x.id === openCaseId)
    if (c) {
      setSelected(c)
      sound.play('select')
    }
    onOpenCaseHandled?.()
  }, [openCaseId]) // eslint-disable-line

  // Резолвим дропы выбранного кейса: настоящие предметы + реальные цены Steam
  useEffect(() => {
    if (!selected) { setResolved(null); return }
    let live = true
    setResolved(null)
    resolveCase(selected)
      .then((r) => live && setResolved(r))
      .catch(() => {
        if (!live) return
        // Деградация: предметы без рыночных цен, открытие доступно
        setResolved(selected.drops.map((d) => {
          const it = dropToItem(d)
          it.price = null
          it.priceSource = null
          return { item: it, chance: d.chance }
        }))
      })
    return () => { live = false }
  }, [selected])

  const ensureResolved = async (c: GameCase): Promise<WeightedItem[] | null> => {
    if (resolved && selected?.id === c.id) return resolved
    try {
      const r = await resolveCase(c)
      if (selected?.id === c.id) setResolved(r)
      return r
    } catch {
      return null
    }
  }

  const doOpen = async (c: GameCase, free = false) => {
    if (spinning || roulette) return
    const isFree = free && c.id === freeCaseId && freeAvailable
    const price = isFree ? 0 : casePriceDp(c)
    if (price > balance) {
      onToast('Недостаточно DP. Пополните баланс')
      return
    }
    const drops = await ensureResolved(c)
    if (!drops || drops.length === 0) {
      onToast('Не удалось загрузить содержимое кейса')
      return
    }
    setSpinning(true)
    sound.play('start')
    if (!isFree) {
      const ok = await onSpend(-price)
      if (!ok) {
        setSpinning(false)
        return
      }
    }
    // Результат определён крипто-роллом ДО запуска анимации
    const winner = pickWeighted(drops).item
    const prices = drops.map((d) => d.item.price).filter((p): p is number => p != null)
    const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0
    const jackpot = winner.price != null && avg > 0 && winner.price > avg * 2.5
    if (isFree) setFreeAt(Date.now())
    setRoulette({ c, drops, winner, jackpot, price: isFree ? 0 : price, free: isFree })
    setSpinning(false)
    setSelected(null)
  }

  const finishOpen = (item: Item, sell: boolean) => {
    const uid = onAddItem(item.id, item.price ?? undefined, item)
    if (roulette) setOpens((o) => ({ ...o, [roulette.c.id]: (o[roulette.c.id] ?? 0) + 1 }))
    onWin({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      caseName: roulette?.c.name ?? '',
      itemName: item.name,
      image: item.image,
      price: item.price ?? null,
      at: Date.now(),
    })
    sound.play(roulette?.jackpot ? 'win' : 'select')
    setRoulette(null)
    if (sell && uid && item.price != null) onSell(uid, item.price)
  }

  // Фильтрация + сортировка
  const q = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    let list = filter === 'all' ? [...CASES] : CASES.filter((c) => c.cat === filter)
    if (q) list = list.filter((c) => c.name.toLowerCase().includes(q))
    if (sort === 'price-asc') list = [...list].sort((a, b) => casePriceDp(a) - casePriceDp(b))
    else if (sort === 'price-desc') list = [...list].sort((a, b) => casePriceDp(b) - casePriceDp(a))
    else if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    return list
  }, [filter, q, sort])

  const flatMode = q !== '' || sort !== 'default' || filter !== 'all'

  const renderCard = (c: GameCase) => {
    const top = topDrops.get(c.id)
    const opened = opens[c.id] ?? 0
    const isFreeCase = c.id === freeCaseId
    return (
      <button
        key={c.id}
        className={`case-card rarity-${c.rarity} cat-${c.cat}`}
        onClick={() => {
          if (spinning) return
          setSelected(c)
          sound.play('select')
        }}
      >
        <div
          className="case-visual"
          style={{
            background: `linear-gradient(160deg, hsl(${c.hue} 45% 14%) 0%, hsl(${c.hue} 40% 9%) 55%, #0b110e 100%)`,
          }}
        >
          <div className="case-box">
            <div className="case-lid" style={{ borderColor: `hsl(${c.hue} 70% 55%)`, background: `linear-gradient(180deg, hsl(${c.hue} 60% 30%), hsl(${c.hue} 55% 18%))` }} />
            <div className="case-body" style={{ background: `linear-gradient(180deg, hsl(${c.hue} 45% 16%), hsl(${c.hue} 40% 8%))`, borderColor: `hsl(${c.hue} 50% 30% / .6)` }} />
          </div>
          <span className="case-glyph">{c.name.charAt(0)}</span>
          {c.tag && <span className={`case-tag tag-${c.tag.toLowerCase()}`}>{c.tag}</span>}
          {isFreeCase && freeAvailable && <span className="case-tag tag-free">FREE</span>}
          <span className="case-cat">{CASE_CAT_LABEL[c.cat]}</span>
        </div>
        <div className="case-info">
          <strong>{c.name}</strong>
          {top && <small className="case-topdrop" title={top.name}>Топ: {top.name} · {moneyDpUsd(top.usd)}</small>}
          <span className="case-price">
            {isFreeCase && freeAvailable ? <em className="free-now">Бесплатно</em> : money(casePriceDp(c))}
            {opened > 0 && <i className="case-opens" title="Сколько раз вы открывали этот кейс">×{opened}</i>}
          </span>
        </div>
      </button>
    )
  }

  return (
    <div className="cases-page">
      <section className="cases-hero">
        <div className="cases-hero-copy">
          <span className="hero-kicker"><span className="hero-live-dot" /> SKINCHANCE ORIGINALS</span>
          <h1>Открывай кейсы.<br /><em>Лови свой дроп.</em></h1>
          <p>От бюджетных открытий до охоты за ножами и перчатками. Выбирай кейс и испытывай удачу.</p>
          <div className="hero-pills">
            <span>✦ {CASES.length} кейсов</span>
            <span>◈ 5 категорий</span>
            <span>↗ Цены Steam Market</span>
            {freeAvailable && <span className="pill-free">🎁 Бесплатный кейс доступен</span>}
          </div>
        </div>
        <div className="cases-hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-case hero-case-back"><i /></div>
          <div className="hero-case hero-case-front"><i /><b>SC</b></div>
          <div className="hero-spark spark-a">✦</div><div className="hero-spark spark-b">✧</div>
          <div className="hero-art-caption">YOUR NEXT DROP</div>
        </div>
      </section>

      <div className="cases-header">
        <div>
          <h2>Выбери свой кейс</h2>
          <p className="cases-subtitle">{CASES.length} кейсов · {CASE_CAT_ORDER.length} коллекций · реальные цены Steam Market</p>
        </div>
        <div className="cases-toolbar">
          <div className="cases-search">
            <Icon n="search" s={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск кейса…" />
          </div>
          <select className="cases-sort" value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
            <option value="default">По популярности</option>
            <option value="price-asc">Сначала дешёвые</option>
            <option value="price-desc">Сначала дорогие</option>
            <option value="name">По названию</option>
          </select>
        </div>
        <div className="cases-filters" role="tablist">
          {CATS.map((f) => (
            <button
              key={f}
              className={filter === f ? 'active' : ''}
              onClick={() => { setFilter(f); sound.play('select') }}
            >
              {f === 'all' ? 'Все' : CASE_CAT_LABEL[f]}
            </button>
          ))}
        </div>
      </div>

      {flatMode ? (
        <div className="cases-grid">
          {filtered.map(renderCard)}
          {filtered.length === 0 && <p className="hint" style={{ gridColumn: '1/-1', textAlign: 'center', padding: 30 }}>Ничего не найдено</p>}
        </div>
      ) : (
        CASE_CAT_ORDER.map((cat) => {
          const items = CASES.filter((c) => c.cat === cat)
          if (!items.length) return null
          return (
            <section key={cat} className="case-section">
              <div className="case-section-head">
                <h3>{CASE_CAT_LABEL[cat]}</h3>
                <span>{items.length}</span>
              </div>
              <div className="cases-grid">
                {items.map(renderCard)}
              </div>
            </section>
          )
        })
      )}

      {selected && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !spinning && setSelected(null)}>
          <div className="modal wide case-modal">
            <header>
              <h3>{selected.name}</h3>
              <button className="icon-btn" onClick={() => setSelected(null)} disabled={spinning} aria-label="Закрыть">
                <Icon n="x" />
              </button>
            </header>
            <div className="case-open-body">
              <div
                className={`case-preview ${spinning ? 'opening' : ''}`}
                style={{
                  background: `linear-gradient(160deg, hsl(${selected.hue} 45% 13%), hsl(${selected.hue} 40% 8%))`,
                  borderColor: `hsl(${selected.hue} 55% 32% / .55)`,
                }}
              >
                <div className="case-box big">
                  <div className="case-lid" style={{ borderColor: `hsl(${selected.hue} 70% 55%)`, background: `linear-gradient(180deg, hsl(${selected.hue} 60% 30%), hsl(${selected.hue} 55% 18%))` }} />
                  <div className="case-body" style={{ background: `linear-gradient(180deg, hsl(${selected.hue} 45% 16%), hsl(${selected.hue} 40% 8%))` }} />
                </div>
                <div className="case-price-big">
                  {selected.id === freeCaseId && freeAvailable ? 'Бесплатно' : money(casePriceDp(selected))}
                </div>
                {topDrops.get(selected.id) && (
                  <div className="case-topdrop-modal">Топ-дроп: {topDrops.get(selected.id)!.name} · {moneyDpUsd(topDrops.get(selected.id)!.usd)}</div>
                )}
              </div>
              <div className="case-drops">
                <h4>
                  Возможные дропы · {selected.drops.length} предметов
                  {resolved == null && <span className="drops-loading"> · загрузка цен…</span>}
                </h4>
                <div className="drops-list">
                  {(resolved ?? selected.drops.map((d) => ({ item: null, chance: d.chance, raw: d }))).map((w, i) => {
                    const it = (w as any).item as Item | null
                    const chance = w.chance
                    if (!it) {
                      const d = (w as any).raw
                      return (
                        <div key={i} className="drop-row drop-loading">
                          <span className="drop-thumb"><span className="drop-ph">···</span></span>
                          <span className="drop-id">Загрузка…</span>
                          <span className="drop-chance">{chance}%</span>
                        </div>
                      )
                    }
                    return (
                      <div key={it.id + i} className="drop-row" style={{ ['--rc' as string]: rarityColor(it.rarity) }}>
                        <span className="drop-thumb"><ItemThumb item={it} /></span>
                        <span className="drop-id" title={it.name}>
                          {it.name}
                          <small className="drop-usd">{moneyDpUsd(it.price)}</small>
                        </span>
                        <span className="drop-chance">{chance}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="case-actions">
                {selected.id === freeCaseId && freeAvailable ? (
                  <button
                    className="btn go free-go"
                    disabled={spinning || resolved == null}
                    onClick={() => doOpen(selected, true)}
                  >
                    {spinning ? 'Открытие…' : 'Открыть бесплатно 🎁'}
                  </button>
                ) : (
                  <button
                    className="btn go"
                    disabled={spinning || resolved == null || casePriceDp(selected) > balance}
                    onClick={() => doOpen(selected)}
                  >
                    {spinning ? 'Списание DP…' : resolved == null ? 'Загрузка цен…' : `Открыть за ${money(casePriceDp(selected))}`}
                  </button>
                )}
                {selected.id !== freeCaseId || !freeAvailable ? (
                  casePriceDp(selected) > balance && <p className="hint">Недостаточно DP — пополните баланс</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {roulette && (
        <CaseRoulette
          caseName={roulette.c.name}
          casePrice={roulette.price}
          drops={roulette.drops}
          winner={roulette.winner}
          jackpot={roulette.jackpot}
          onClaim={() => finishOpen(roulette.winner, false)}
          onSell={(item) => finishOpen(item, true)}
        />
      )}
    </div>
  )
}

const CATS: (CaseCat | 'all')[] = ['all', ...CASE_CAT_ORDER]

function ItemThumb({ item }: { item: Item }) {
  const [failed, setFailed] = useState(false)
  if (!item.image || failed) {
    return <span className="drop-ph" style={{ color: rarityColor(item.rarity) }}>{item.weapon.slice(0, 2)}</span>
  }
  return <img src={item.image} alt="" loading="lazy" onError={() => setFailed(true)} />
}

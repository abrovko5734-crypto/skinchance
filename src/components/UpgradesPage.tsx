import { useEffect, useMemo, useRef, useState } from 'react'
import { dpToUsd, load, money, moneyDpUsd, save, usdToDp } from '../lib/storage'
import { sound } from '../lib/sound'
import { calcOdds, type Odds, type Outcome } from '../lib/odds'
import { catalog } from '../services/itemCatalog'
import { usdOf, withPrice } from '../services/pricing'
import { MULT_MAX, MULT_MIN, performUpgrade, pickUpgradeTarget, type EngineResult, type EngineStep } from '../services/upgradeEngine'
import { rarityColor, rarityRu, type Entry, type Item, type Query } from '../services/types'
import { UpgradeWheel, type WheelHandle } from './UpgradeWheel'
import { UpgradeResultModal } from './UpgradeResultModal'
import { SkinSelectorModal } from './SkinSelectorModal'
import { UpgradeHistory, type HistoryRow } from './UpgradeHistory'
import { Icon, ItemImage } from './ui'

interface Props {
  inventory: Entry[]
  balance: number
  userKey: string
  onRemoveItems: (uids: string[]) => void
  onAddItems: (items: Item[]) => void
  onSpend: (dp: number) => Promise<boolean>
  onToast: (m: string) => void
  onTopUp: () => void
}

const MAX_STAKE_ITEMS = 6
const MULTS = [1.5, 1.75, 2, 2.5, 3, 5]
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

const DEMO_ROWS: HistoryRow[] = [
  { id: 'd1', player: 'xX_Killer_Xx', hue: 265, src: 'AK-47 | Redline', srcPrice: 35, dst: 'M4A1-S | Printstream', dstPrice: 140, status: 'win' },
  { id: 'd2', player: 'clover_fan', hue: 140, src: 'AWP | Asiimov', srcPrice: 85, dst: 'Karambit | Doppler', dstPrice: 900, status: 'clover' },
  { id: 'd3', player: 'skin_king', hue: 20, src: 'USP-S | Kill Confirmed', srcPrice: 95, dst: 'Desert Eagle | Blaze', dstPrice: 420, status: 'fail' },
  { id: 'd4', player: 'no_scope', hue: 200, src: 'Glock-18 | Fade', srcPrice: 280, dst: 'AWP | Dragon Lore', dstPrice: 8500, status: 'fail' },
  { id: 'd5', player: 'trade_up', hue: 330, src: 'Karambit | Doppler', srcPrice: 650, dst: 'Butterfly Knife | Fade', dstPrice: 1500, status: 'win' },
]

export function UpgradesPage({ inventory, balance, userKey, onRemoveItems, onAddItems, onSpend, onToast, onTopUp }: Props) {
  const [stakes, setStakes] = useState<string[]>([]) // uid инвентаря
  const [balDp, setBalDp] = useState(0)
  const [mult, setMult] = useState(2)
  const [customTarget, setCustomTarget] = useState<Item | null>(null)
  const [picker, setPicker] = useState<'stake' | 'target' | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [landed, setLanded] = useState<Outcome | null>(null)
  const [curOdds, setCurOdds] = useState<Odds | null>(null)
  const [curStep, setCurStep] = useState<EngineStep | null>(null)
  const [preview, setPreview] = useState<Item | null>(null)
  const [result, setResult] = useState<EngineResult | null>(null)
  const [history, setHistory] = useState<HistoryRow[]>(() => [...DEMO_ROWS, ...load<HistoryRow[]>(`hist.${userKey}`, [])])
  const wheelRef = useRef<WheelHandle>(null)
  const skipRef = useRef(false)
  const histKey = `hist.${userKey}`

  useEffect(() => { setHistory([...DEMO_ROWS, ...load<HistoryRow[]>(histKey, [])]) }, [histKey])
  useEffect(() => { save(histKey, history.filter((h) => h.you)) }, [history, histKey])

  const stakeEntries = useMemo(
    () => inventory.filter((e) => e.uid && stakes.includes(e.uid)),
    [inventory, stakes],
  )

  const itemsUsd = useMemo(
    () => stakeEntries.reduce((s, e) => s + (usdOf(e.item) ?? 0), 0),
    [stakeEntries],
  )
  const stakeUsd = useMemo(() => itemsUsd + dpToUsd(Math.min(balDp, balance)), [itemsUsd, balDp, balance])

  // Предпросмотр цели первого шага: ручная цель или авто-предмет ~x mult
  useEffect(() => {
    if (stakeUsd <= 0) { setPreview(null); return }
    let alive = true
    const desired = customTarget ? (usdOf(customTarget) ?? stakeUsd * mult) : stakeUsd * mult
    pickUpgradeTarget(desired).then((it) => { if (alive) setPreview(customTarget ?? it) })
    return () => { alive = false }
  }, [stakeUsd, mult, customTarget])

  const previewUsd = preview ? usdOf(preview) : null
  const odds = useMemo(
    () => (stakeUsd > 0 && previewUsd ? calcOdds(stakeUsd, previewUsd, undefined, true) : calcOdds(0, 0)),
    [stakeUsd, previewUsd],
  )
  const shownOdds = curOdds ?? odds

  const stakeLabel = useMemo(() => {
    const parts: string[] = []
    if (stakeEntries.length) parts.push(`${stakeEntries.length} предм.`)
    const bal = Math.min(balDp, balance)
    if (bal > 0) parts.push(money(bal))
    return parts.join(' + ') || 'пусто'
  }, [stakeEntries.length, balDp, balance])

  const canUpgrade =
    !spinning && stakeUsd > 0.001 && odds.valid && (stakeEntries.length > 0 || balDp > 0)

  const toggleStake = (uid: string) => {
    sound.play('select')
    setStakes((prev) => {
      if (prev.includes(uid)) return prev.filter((x) => x !== uid)
      if (prev.length >= MAX_STAKE_ITEMS) { onToast(`Максимум ${MAX_STAKE_ITEMS} предметов в ставке`); return prev }
      return [...prev, uid]
    })
  }

  const stakeFetcher = async (q: Query): Promise<Entry[]> => {
    const t = q.text.trim().toLowerCase()
    let list = inventory.filter((e) => e.item.available !== false)
    if (t) {
      list = list.filter((e) =>
        e.item.name.toLowerCase().includes(t) ||
        e.item.weapon.toLowerCase().includes(t) ||
        e.item.skin.toLowerCase().includes(t))
    }
    if (q.category !== 'all') list = list.filter((e) => e.item.category === q.category)
    if (q.weapon) list = list.filter((e) => e.item.weapon === q.weapon)
    if (q.rarity) list = list.filter((e) => e.item.rarity === q.rarity)
    if (q.min != null) list = list.filter((e) => (usdOf(e.item) ?? 0) >= q.min!)
    if (q.max != null) list = list.filter((e) => (usdOf(e.item) ?? Infinity) <= q.max!)
    return list
      .slice()
      .sort((a, b) => (usdOf(b.item) ?? 0) - (usdOf(a.item) ?? 0))
      .map((e) => ({
        ...e,
        disabledReason: e.uid && stakes.includes(e.uid)
          ? 'Уже в ставке'
          : usdOf(e.item) == null
            ? 'Нет цены'
            : undefined,
      }))
  }

  const targetFetcher = async (q: Query): Promise<Entry[]> => {
    const entries = await catalog.search(q)
    const batch = entries.slice(0, 24).map((e) => e.item)
    await catalog.refreshPrices(batch).catch(() => {})
    return entries.map((e) => ({ ...e, item: withPrice(e.item) }))
  }

  /** Ожидание, прерываемое кнопкой «Пропустить». */
  const wait = (ms: number) => new Promise<void>((res) => {
    const t0 = Date.now()
    const iv = setInterval(() => {
      if (skipRef.current || Date.now() - t0 >= ms) { clearInterval(iv); res() }
    }, 50)
  })

  const doUpgrade = async () => {
    if (!canUpgrade) return
    setSpinning(true)
    setLanded(null)
    setCurStep(null)
    skipRef.current = false
    sound.play('start')

    const uids = stakeEntries.map((e) => e.uid!).filter(Boolean)
    const balPart = Math.min(balDp, balance)
    if (balPart > 0) {
      const ok = await onSpend(-balPart)
      if (!ok) {
        setSpinning(false)
        onToast('Не удалось списать DP')
        return
      }
    }
    onRemoveItems(uids)
    setStakes([])
    setBalDp(0)

    // Множитель для серии: ручная цель задаёт свой множитель от цены
    const effMult = customTarget && previewUsd
      ? Math.min(MULT_MAX, Math.max(MULT_MIN, previewUsd / stakeUsd))
      : mult

    let res: EngineResult
    try {
      const label = `${stakeEntries.length ? `${stakeEntries.length} предм.` : ''}${balPart > 0 ? (stakeEntries.length ? ' + ' : '') + money(balPart) : ''}` || 'Ставка'
      res = await performUpgrade(stakeUsd, effMult, label, customTarget)
    } catch {
      onAddItems(stakeEntries.map((e) => e.item))
      if (balPart > 0) await onSpend(balPart)
      setSpinning(false)
      onToast('Ошибка апгрейда — ставка возвращена')
      return
    }

    // Анимация: колесо для каждого шага серии
    const wheel = wheelRef.current
    for (let i = 0; i < res.steps.length; i++) {
      const s = res.steps[i]
      setCurStep(s)
      setCurOdds(s.odds)
      setLanded(null)
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      if (wheel) await wheel.spin(s.roll, s.odds)
      setLanded(s.outcome)
      sound.play(s.outcome === 'win' ? 'win' : s.outcome === 'clover' ? 'clover' : 'fail')
      await wait(s.outcome === 'clover' ? 1600 : s.outcome === 'fail' ? 1400 : 1000)
      if (s.outcome === 'fail') break
    }

    setCurOdds(null)
    setLanded(null)
    setCurStep(null)
    setSpinning(false)
    if (res.final) onAddItems([res.final])
    setCustomTarget(null)
    setResult(res)

    const row: HistoryRow = {
      id: `u${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
      player: 'Вы', hue: 140,
      src: res.streak > 1 ? `${stakeLabel} · серия x${res.streak}` : stakeLabel,
      srcPrice: stakeUsd,
      dst: res.final?.name,
      dstPrice: res.final ? usdOf(res.final) ?? undefined : undefined,
      status: res.outcome === 'win' ? (res.steps.some((s) => s.outcome === 'clover') ? 'clover' : 'win') : 'fail',
      you: true,
    }
    setHistory((h) => [row, ...h].slice(0, 60))
    onToast(res.final
      ? `Серия x${res.streak}: ${res.final.name}`
      : `Серия x${res.streak} оборвалась — ставка сгорела`)
  }

  const resetAll = () => { setStakes([]); setBalDp(0); setCustomTarget(null); setResult(null) }
  const repeatSame = () => { setResult(null); setStakes([]); setBalDp(0); setCustomTarget(null) }

  return (
    <div className="upgrades-page">
      <div className="upg-head">
        <div>
          <h2>Апгрейдер</h2>
          <p>Каждый выигрыш автоматически идёт в следующую попытку — <b>серия растёт</b>, пока не будет промах. Clover x2 удваивает банк.</p>
        </div>
        <div className="upg-balance">
          <span>Баланс</span>
          <strong>{money(balance)}</strong>
          <button className="btn ghost btn-sm" onClick={onTopUp}>Пополнить</button>
        </div>
      </div>

      <div className="upg-grid">
        {/* ===== СТАВКА ===== */}
        <section className="card upg-panel">
          <h4 className="eyebrow">Ваша ставка</h4>
          <div className="stake-slots">
            {Array.from({ length: MAX_STAKE_ITEMS }).map((_, i) => {
              const e = stakeEntries[i]
              return (
                <div key={i} className={`slot ${e ? 'filled' : ''}`}>
                  {e ? (
                    <>
                      <ItemImage item={e.item} size="sm" />
                      <button className="slot-x" onClick={() => e.uid && toggleStake(e.uid)} aria-label="Убрать">×</button>
                    </>
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </div>
              )
            })}
          </div>
          <div className="stake-total">
            Итого: <b>{money(usdToDp(stakeUsd))}</b>
          </div>

          <div className="bal-stake">
            <label htmlFor="balStake">Баланс DP в ставке</label>
            <div className="bal-row">
              <input
                id="balStake"
                type="range"
                min={0}
                max={Math.floor(balance)}
                step={1}
                value={Math.min(balDp, Math.floor(balance))}
                disabled={balance <= 0}
                onChange={(e) => setBalDp(Number(e.target.value))}
              />
              <input
                className="num"
                type="number"
                min={0}
                max={Math.floor(balance)}
                value={Math.min(balDp, Math.floor(balance))}
                disabled={balance <= 0}
                onChange={(e) => setBalDp(Math.max(0, Math.min(balance, Number(e.target.value) || 0)))}
              />
              <button className="btn ghost btn-sm" disabled={balance <= 0} onClick={() => setBalDp(Math.floor(balance))}>MAX</button>
            </div>
            <small>Доступно: {money(balance)}</small>
            {balance <= 0 && <small className="hint">Баланс пуст — <button className="linklike" onClick={onTopUp}>пополнить</button></small>}
          </div>

          <button className="btn ghost" onClick={() => setPicker('stake')} disabled={spinning}>
            <Icon n="plus" s={16} /> Добавить предметы ({stakeEntries.length}/{MAX_STAKE_ITEMS})
          </button>
        </section>

        {/* ===== ЦЕНТР: КОЛЕСО + ШАНС + СЕРИЯ ===== */}
        <section className="upg-center">
          {spinning && curStep && (
            <div className="streak-bar">
              <span className="streak-pips">
                {Array.from({ length: Math.min(curStep.index, 10) }).map((_, i) => <i key={i} className={i < curStep.index - 1 ? 'done' : 'cur'} />)}
              </span>
              <strong>Streak {curStep.index}x</strong>
              <span className="streak-values">{moneyDpUsd(curStep.stake)} → {moneyDpUsd(curStep.target)}</span>
            </div>
          )}
          <div className="wheel-wrap">
            <UpgradeWheel ref={wheelRef} odds={shownOdds} landed={landed} spinning={spinning} />
          </div>
          <div className="chance-box">
            <div className="chance-num">
              {shownOdds.valid ? shownOdds.winChance.toFixed(2) : '—'}<small>%</small>
            </div>
            <div className="chance-sub">
              {shownOdds.valid
                ? <>шанс шага{shownOdds.cloverChance > 0 && <span className="clover-tag"> + Clover {shownOdds.cloverChance.toFixed(1)}%</span>}</>
                : 'выберите ставку'}
            </div>
            {shownOdds.valid && (
              <div className="chance-bar">
                <i className="seg-win" style={{ width: `${shownOdds.winChance}%` }} />
                {shownOdds.cloverChance > 0 && <i className="seg-clover" style={{ width: `${shownOdds.cloverChance}%` }} />}
              </div>
            )}
          </div>
          <div className="preset-row" title="Множитель цели на каждом шаге серии">
            {MULTS.map((m) => (
              <button
                key={m}
                className={`preset ${mult === m && !customTarget ? 'on' : ''}`}
                disabled={stakeUsd <= 0 || spinning}
                onClick={() => { setMult(m); setCustomTarget(null); sound.play('select') }}
              >
                x{m}
              </button>
            ))}
          </div>
          {spinning ? (
            <button className="btn ghost upg-skip" onClick={() => { skipRef.current = true; wheelRef.current?.skip() }}>
              Пропустить
            </button>
          ) : (
            <button className="btn primary upg-go" disabled={!canUpgrade} onClick={doUpgrade}>
              {odds.valid ? `В игру · ${money(usdToDp(stakeUsd))}` : 'В игру'}
            </button>
          )}
          {stakeUsd > 0 && previewUsd != null && !odds.valid && (
            <p className="hint">Цена цели должна быть выше ставки</p>
          )}
        </section>

        {/* ===== СЛЕДУЮЩИЙ ПРИЗ ===== */}
        <section className="card upg-panel">
          <h4 className="eyebrow">Приз серии</h4>
          {preview ? (
            <div className="target-card">
              <ItemImage item={preview} size="lg" />
              <div className="target-info">
                <small style={{ color: rarityColor(preview.rarity) }}>{rarityRu(preview.rarity)}</small>
                <strong>{preview.name}</strong>
                <span className="target-price">{moneyDpUsd(previewUsd)}</span>
              </div>
              <div className="btn-row">
                <button className="btn ghost btn-sm" disabled={spinning} onClick={() => setPicker('target')}>
                  <Icon n="swap" s={14} /> Сменить
                </button>
                {customTarget && (
                  <button className="btn ghost danger btn-sm" disabled={spinning} onClick={() => setCustomTarget(null)} aria-label="Сбросить цель">
                    <Icon n="x" s={14} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-slot">
              <div className="slot-ring"><Icon n="search" s={24} /></div>
              <p>Добавьте ставку — приз подберётся автоматически</p>
            </div>
          )}
          {stakeUsd > 0 && preview && (
            <p className="hint">
              {customTarget
                ? `Шаг 1: ручная цель · дальше ×${effLabel(mult)}`
                : `Каждый выигрыш → новый приз ~×${mult} от банка`}
            </p>
          )}
        </section>
      </div>

      <UpgradeHistory rows={history} />

      {picker === 'stake' && (
        <SkinSelectorModal
          mode="inventory"
          fetcher={stakeFetcher}
          selected={undefined}
          onPick={(e) => { if (e.uid) toggleStake(e.uid) }}
          onClose={() => setPicker(null)}
        />
      )}
      {picker === 'target' && (
        <SkinSelectorModal
          mode="catalog"
          fetcher={targetFetcher}
          selected={customTarget?.id}
          onPick={(e) => { setCustomTarget(withPrice(e.item)); setPicker(null); sound.play('select') }}
          onClose={() => setPicker(null)}
        />
      )}

      {result && (
        <UpgradeResultModal
          res={result}
          onClose={() => setResult(null)}
          onRepeat={repeatSame}
          onNew={resetAll}
        />
      )}
    </div>
  )
}

const effLabel = (m: number) => (m % 1 === 0 ? `${m}` : m.toFixed(2).replace(/0$/, ''))

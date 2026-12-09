import { calcOdds, resolveRoll, secureRoll, type Odds, type Outcome } from '../lib/odds'
import { catalog } from './itemCatalog'
import { usdOf, withPrice } from './pricing'
import type { Item } from './types'

export interface EngineStep {
  index: number      // номер шага серии (1..N)
  stake: number      // USD — стоимость ставки на этом шаге
  target: number     // USD — цена цели
  odds: Odds
  roll: number
  outcome: Outcome
  targetItem: Item
}

export interface EngineResult {
  outcome: 'win' | 'fail'
  streak: number          // сколько выигрышей подряд прошло
  stake: number           // USD — исходная ставка
  final?: Item            // выигранный предмет (если дошли до конца)
  steps: EngineStep[]
  sourceLabel: string
}

/** Максимум шагов серии — дальше серия завершается выигрышем. */
export const UPGRADE_MAX_STEPS = 10
export const MULT_MIN = 1.2
export const MULT_MAX = 6

function virtualItem(usd: number): Item {
  return {
    id: `virtual-${Math.round(usd * 100)}`,
    name: `Skin ~$${usd.toFixed(0)}`,
    weapon: 'Custom', skin: 'Upgrade', category: 'weapon', rarity: 'Mil-Spec',
    wear: 'Field-Tested', stattrak: false, souvenir: false, collection: '',
    image: null, basePriceUsd: usd, priceSource: 'estimate', price: usd, available: true,
  }
}

/** Предмет каталога с ценой около desiredUsd (с расширением диапазона). */
export async function pickUpgradeTarget(desiredUsd: number, exclude?: Item): Promise<Item> {
  for (const [lo, hi] of [[0.6, 1.4], [0.35, 2.2], [0.1, 5], [0.02, 30]] as const) {
    const it = await catalog.closest(desiredUsd * hi, desiredUsd * lo, exclude)
    if (it) return it
  }
  return virtualItem(desiredUsd)
}

/**
 * Серия апгрейдов «как на SkinBro»: ставка против цели ~x`mult`.
 * Каждый выигрыш автоматически становится следующей ставкой — серия растёт,
 * пока не будет промах (всё сгорает) или не достигнут лимит шагов.
 * Clover x2 удваивает текущую стоимость и продолжает серию.
 */
export async function performUpgrade(
  stakeUsd: number,
  mult: number,
  sourceLabel = 'Ставка',
  firstTarget?: Item | null,
): Promise<EngineResult> {
  const m = Math.min(MULT_MAX, Math.max(MULT_MIN, mult))
  const steps: EngineStep[] = []
  let stake = stakeUsd
  let lastItem: Item | undefined

  for (let i = 0; i < UPGRADE_MAX_STEPS; i++) {
    const desired = stake * m
    const item = i === 0 && firstTarget ? withPrice(firstTarget) : await pickUpgradeTarget(desired, lastItem)
    const tPrice = usdOf(item) ?? desired
    const odds = calcOdds(stake, Math.max(tPrice, stake * 1.01), undefined, true)
    const roll = secureRoll()
    let outcome = resolveRoll(roll, odds)
    if (i === UPGRADE_MAX_STEPS - 1 && outcome === 'clover') outcome = 'win'

    steps.push({ index: i + 1, stake, target: tPrice, odds, roll, outcome, targetItem: item })
    lastItem = item

    if (outcome === 'fail') break
    // Выигрыш/Clover: приз становится следующей ставкой
    stake = outcome === 'clover' ? tPrice * odds.cloverMultiplier : tPrice
  }

  const last = steps[steps.length - 1]
  const won = last?.outcome !== 'fail'
  return {
    outcome: won ? 'win' : 'fail',
    streak: steps.filter((s) => s.outcome !== 'fail').length,
    stake: stakeUsd,
    final: won ? last.targetItem : undefined,
    steps,
    sourceLabel,
  }
}

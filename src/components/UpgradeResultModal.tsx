import { moneyDpUsd } from '../lib/storage'
import type { EngineResult } from '../services/upgradeEngine'
import { Clover, Icon, ItemImage, Modal } from './ui'
import { Confetti } from './Confetti'

interface Props { res: EngineResult; onClose: () => void; onRepeat: () => void; onNew: () => void }
export function UpgradeResultModal({ res, onClose, onRepeat, onNew }: Props) {
  const { outcome, final, steps, streak } = res
  const fail = outcome === 'fail'
  const hadClover = steps.some((s) => s.outcome === 'clover')
  return (
    <Modal title={fail ? `Серия x${streak} оборвалась` : streak > 1 ? `Серия x${streak}!` : 'Апгрейд успешен'} onClose={onClose}>
      {!fail && <Confetti />}
      <div className={`result r-${outcome}`}>
        <div className="r-badge">{hadClover ? <Clover size={34} /> : fail ? <Icon n="x" s={24} /> : <Icon n="check" s={24} />}</div>
        {final ? (<>
          <ItemImage item={final} size="lg" />
          <h3>{final.name}</h3>
          <strong className="r-price">{moneyDpUsd(final.price)}</strong>
          {streak > 1 && <p className="r-note">Серия из {streak} апгрейдов подряд: {moneyDpUsd(res.stake)} → {moneyDpUsd(final.price ?? 0)}.</p>}
          {hadClover && <p className="r-note">Clover x2 сработал — банк удваивался по ходу серии.</p>}
          <p className="r-meta">{res.sourceLabel} ({moneyDpUsd(res.stake)}) списана</p>
        </>) : (<>
          <p className="r-fail-t">Цель не получена</p>
          <p className="r-meta">
            {res.sourceLabel} ({moneyDpUsd(res.stake)}) сгорела.
            {steps.length > 1
              ? ` Серия дошла до шага ${steps.length}: ${moneyDpUsd(steps[steps.length - 1].stake)} → ${moneyDpUsd(steps[steps.length - 1].target)}.`
              : ` Выпало ${res.steps[0].roll.toFixed(2)} — вне зоны успеха (${res.steps[0].odds.totalWin}%).`}
          </p>
        </>)}
        <div className="btn-row wide">
          {fail ? (
            <>
              <button className="btn primary" onClick={onClose}>Понятно</button>
              <button className="btn ghost" onClick={onNew}>Новая серия</button>
            </>
          ) : (
            <>
              <button className="btn primary" onClick={onClose}>Забрать</button>
              <button className="btn ghost" onClick={onRepeat}>Ещё раз</button>
              <button className="btn ghost" onClick={onNew}>Новая ставка</button>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}

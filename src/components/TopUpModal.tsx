import { Icon } from './ui'

interface Props { onClose: () => void; onDemo?: () => void }

export function TopUpModal({ onClose, onDemo }: Props) {
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <header>
          <h3>Пополнение DP</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <Icon n="x" />
          </button>
        </header>
        <div className="topup-body">
          <p>Пополнение только через Telegram. Бесплатной выдачи баланса нет.</p>
          <div className="topup-packages">
            {[100, 500, 1000, 5000, 10000].map((dp) => (
              <div key={dp} className="topup-pkg">
                <strong>{dp.toLocaleString('ru-RU')} DP</strong>
              </div>
            ))}
          </div>
          <ol>
            <li>
              Напишите в Telegram:{' '}
              <a href="https://t.me/Keldisqq" target="_blank" rel="noreferrer">
                @Keldisqq
              </a>
            </li>
            <li>Укажите свой Steam ID из профиля</li>
            <li>Сумму в DP и способ оплаты</li>
          </ol>
          <a className="btn go" href="https://t.me/Keldisqq" target="_blank" rel="noreferrer">
            Написать @Keldisqq
          </a>
          {onDemo && (
            <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={onDemo}>
              Демо-пополнение +1 000 DP (гость)
            </button>
          )}
          <p className="hint">
            После оплаты администратор зачислит DP на ваш аккаунт через админ-панель.
          </p>
        </div>
      </div>
    </div>
  )
}

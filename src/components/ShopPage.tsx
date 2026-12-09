import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { catalog } from '../services/itemCatalog'
import type { Currency, Item, Query, Rates } from '../services/types'
import { EMPTY_QUERY, rarityColor, rarityRu } from '../services/types'
import { convertUsd, formatMoney } from '../services/currency'

interface Props { currency: Currency; rates: Rates; onBuy: (item: Item) => void }

export function ShopPage({ currency, rates, onBuy }: Props) {
  const [query, setQuery] = useState<Query>({ ...EMPTY_QUERY })
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Item | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    catalog.search(query).then((entries) => {
      if (!cancelled) { setItems(entries.map((e) => e.item)); setLoading(false) }
    })
    return () => { cancelled = true }
  }, [query])

  return (
    <div>
      <h2 className="section-title">Каталог скинов CS2</h2>
      <div className="filters">
        <input placeholder="Поиск по названию…" value={query.text} onChange={(e) => setQuery((q) => ({ ...q, text: e.target.value }))} />
        <select value={query.category} onChange={(e) => setQuery((q) => ({ ...q, category: e.target.value as any }))}>
          <option value="all">Все категории</option><option value="weapon">Оружие</option><option value="knife">Ножи</option><option value="gloves">Перчатки</option>
        </select>
        <select value={query.rarity} onChange={(e) => setQuery((q) => ({ ...q, rarity: e.target.value }))}>
          <option value="">Любая редкость</option>
          {['Consumer Grade','Industrial Grade','Mil-Spec','Restricted','Classified','Covert','Contraband','Extraordinary'].map((r) => (
            <option key={r} value={r}>{rarityRu(r)}</option>
          ))}
        </select>
        <select value={query.sort} onChange={(e) => setQuery((q) => ({ ...q, sort: e.target.value as any }))}>
          <option value="price-desc">Цена ↓</option><option value="price-asc">Цена ↑</option>
          <option value="name">Название</option><option value="rarity">Редкость</option><option value="popular">Популярность</option>
        </select>
      </div>
      {loading ? (
        <div className="skin-grid">{Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skin-card"><div className="skin-card-img skeleton" style={{ height: 160 }} /><div className="skin-card-body"><div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 8 }} /><div className="skeleton" style={{ height: 18, width: '80%', marginBottom: 12 }} /><div className="skeleton" style={{ height: 20, width: '50%' }} /></div></div>
        ))}</div>
      ) : items.length === 0 ? (
        <div className="empty"><h3>Ничего не найдено</h3><p>Измените фильтры</p></div>
      ) : (
        <div className="skin-grid">
          <AnimatePresence mode="popLayout">
            {items.map((item) => {
              const price = item.basePriceUsd != null ? convertUsd(item.basePriceUsd, currency, rates) : null
              return (
                <motion.div key={item.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="skin-card" onClick={() => setSelected(item)}>
                  <div className="skin-card-img">{item.image ? <img src={item.image} alt={item.name} loading="lazy" /> : <div style={{ color: 'var(--text-dim)', fontSize: 13 }}>Нет изображения</div>}</div>
                  <div className="skin-card-body">
                    <div className="skin-card-rarity" style={{ color: rarityColor(item.rarity) }}>{rarityRu(item.rarity)}</div>
                    <div className="skin-card-name">{item.name}</div>
                    <div className="skin-card-footer">
                      <span className="skin-card-price">{price != null ? formatMoney(price, currency) : '—'}</span>
                      <span className="skin-card-wear">{item.wear.split(' ').map((w) => w[0]).join('')}</span>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
      <AnimatePresence>
        {selected && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}>
            <motion.div className="modal" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ textAlign: 'center', marginBottom: 16 }}>{selected.image && <img src={selected.image} alt={selected.name} style={{ maxHeight: 180, margin: '0 auto', filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.5))' }} />}</div>
              <div style={{ color: rarityColor(selected.rarity), fontSize: '0.75rem', fontWeight: 600, marginBottom: 4 }}>{rarityRu(selected.rarity)} · {selected.wear}</div>
              <h2>{selected.name}</h2>
              <p>Категория: {selected.category === 'knife' ? 'Нож' : selected.category === 'gloves' ? 'Перчатки' : 'Оружие'}{selected.collection ? ` · ${selected.collection}` : ''}</p>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, margin: '12px 0 20px' }}>
                {selected.basePriceUsd != null ? formatMoney(convertUsd(selected.basePriceUsd, currency, rates), currency) : 'Цена уточняется'}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { onBuy(selected); setSelected(null) }}>Купить</button>
                <button className="btn btn-ghost" onClick={() => setSelected(null)}>Закрыть</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

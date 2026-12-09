export type Category = 'weapon' | 'knife' | 'gloves'
export type Wear = 'Factory New' | 'Minimal Wear' | 'Field-Tested' | 'Well-Worn' | 'Battle-Scarred'
export type Currency = 'UAH' | 'RUB' | 'USD'

export const RARITIES = ['Consumer Grade','Industrial Grade','Mil-Spec','Restricted','Classified','Covert','Contraband','Extraordinary'] as const
export const RARITY_COLOR: Record<string,string> = {'Consumer Grade':'#b0c3d9','Industrial Grade':'#5e98d9','Mil-Spec':'#4b69ff',Restricted:'#8847ff',Classified:'#d32ce6',Covert:'#eb4b4b',Contraband:'#e4ae39',Extraordinary:'#ffd24a'}
export const RARITY_RU: Record<string,string> = {'Consumer Grade':'Обычный','Industrial Grade':'Промышленный','Mil-Spec':'Армейский',Restricted:'Запрещённый',Classified:'Засекреченный',Covert:'Тайный',Contraband:'Контрабанда',Extraordinary:'Особый'}
export const rarityRu = (r: string) => RARITY_RU[r] ?? r
export const rarityColor = (r: string) => RARITY_COLOR[r] ?? '#8d9b91'

export interface Item {
  id: string; name: string; weapon: string; skin: string; category: Category; rarity: string
  wear: Wear; stattrak: boolean; souvenir: boolean; collection: string
  image: string | null; basePriceUsd: number | null; priceSource: 'market' | 'table' | 'estimate' | null
  price?: number | null; float?: number; available: boolean
}
export interface Entry { item: Item; uid?: string; disabledReason?: string }
export interface Query {
  text: string; category: 'all' | Category; weapon: string; rarity: string
  wear?: string; special?: 'all' | 'stattrak' | 'souvenir'
  min: number | null; max: number | null; sort: 'price-desc' | 'price-asc' | 'name' | 'rarity' | 'popular' | 'newest'
}
export const EMPTY_QUERY: Query = { text: '', category: 'all', weapon: '', rarity: '', wear: '', special: 'all', min: null, max: null, sort: 'price-desc' }
export interface Rates { UAH: number; RUB: number; USD: number; updatedAt: string; source: string }
export interface PromoCode {
  code: string; reward_type: 'skin' | 'percent' | 'fixed' | 'balance'
  discount_percent?: number; fixed_discount?: number; reward_amount?: number; reward_currency?: Currency
  reward_skin_id?: string; reward_skin_price?: number; max_activations: number; used_activations: number
  per_user_limit: number; min_order_amount?: number; starts_at?: string; expires_at?: string; status: 'active' | 'disabled'
}
export interface Order {
  order_id: string; user_id: string; skin_id: string; skin_name: string; price: number; currency: Currency
  promo_code?: string; payment_status: 'pending' | 'paid' | 'failed'; purchased_at: string; transaction_id?: string
}
export interface LabProgress {
  level: number; xp: number; xpToNext: number; title: string; achievements: string[]
  dailyStreak: number; lastDaily: string | null; collections: Record<string, string[]>
}
export const LAB_LEVELS = [
  { level: 1, title: 'Новичок', xp: 0 },
  { level: 2, title: 'Исследователь', xp: 100 },
  { level: 3, title: 'Эксперт', xp: 300 },
  { level: 4, title: 'Мастер', xp: 700 },
  { level: 5, title: 'Легенда', xp: 1500 },
]

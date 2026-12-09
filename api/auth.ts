// Единая serverless-функция Vercel: /api/auth?a=login|callback|logout|me|credit|delta|balance|set|odds|odds_set|odds_user|promos|promo_create|promo_toggle|promo_delete|promo_redeem
// Вход через Steam OpenID. Баланс в Redis (Upstash). Новый игрок = 0.
// credit/balance/set/odds_*/promo_* — только админ (VITE_ADMIN_STEAM_IDS), кроме odds (публичный) и promo_redeem (любой залогиненный).
import { createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE = 'sc_session'
const MAX_AGE = 60 * 60 * 24 * 30
const SECRET = () => process.env.SESSION_SECRET || ''
const REDIS_URL = () => process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || ''
const REDIS_TOKEN = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || ''

type Session = { id: string; name: string; avatar: string; exp: number }

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  })

async function redis(...cmd: (string | number)[]): Promise<unknown> {
  const r = await fetch(REDIS_URL(), {
    method: 'POST',
    headers: { authorization: `Bearer ${REDIS_TOKEN()}`, 'content-type': 'application/json' },
    body: JSON.stringify(cmd),
  })
  const j = (await r.json()) as { result?: unknown; error?: string }
  if (!r.ok || j.error) throw new Error(j.error || 'redis error')
  return j.result
}

const sign = (payload: string) => createHmac('sha256', SECRET()).update(payload).digest('base64url')

function makeCookie(s: Session) {
  const p = Buffer.from(JSON.stringify(s)).toString('base64url')
  return `${COOKIE}=${p}.${sign(p)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE}`
}
const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`

function readSession(req: Request): Session | null {
  const raw = (req.headers.get('cookie') || '')
    .split(/;\s*/)
    .find((c) => c.startsWith(COOKIE + '='))
    ?.slice(COOKIE.length + 1)
  if (!raw) return null
  const [p, sig] = raw.split('.')
  if (!p || !sig) return null
  const a = Buffer.from(sig)
  const b = Buffer.from(sign(p))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const s = JSON.parse(Buffer.from(p, 'base64url').toString()) as Session
    return s.exp > Date.now() / 1000 && /^\d{17}$/.test(s.id) ? s : null
  } catch {
    return null
  }
}

function getAdminIds(): string[] {
  const raw = process.env.VITE_ADMIN_STEAM_IDS || process.env.ADMIN_STEAM_IDS || ''
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function isAdmin(id: string): boolean {
  const ids = getAdminIds()
  return ids.length > 0 && ids.includes(String(id))
}

const EDGE_DEFAULT = 0.02
const clampEdge = (n: number) => (Number.isFinite(n) ? Math.min(0.9, Math.max(0, n)) : EDGE_DEFAULT)

async function scanKeys(match: string): Promise<string[]> {
  const out: string[] = []
  let cur = '0'
  do {
    const r = (await redis('SCAN', cur, 'MATCH', match, 'COUNT', '200')) as [string, string[]]
    cur = r[0]
    out.push(...(r[1] || []))
  } while (cur !== '0')
  return out
}

async function steamProfile(id: string) {
  try {
    const x = await (await fetch(`https://steamcommunity.com/profiles/${id}?xml=1`)).text()
    const pick = (tag: string) =>
      x.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`))?.[1]?.trim() || ''
    return { name: pick('steamID').slice(0, 40) || 'Player', avatar: pick('avatarFull') }
  } catch {
    return { name: 'Player', avatar: '' }
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const origin = url.origin
  const a = url.searchParams.get('a')

  if (!SECRET()) return json({ error: 'config', message: 'Не задан SESSION_SECRET' }, 500)

  if (a === 'login') {
    const p = new URLSearchParams({
      'openid.ns': 'http://specs.openid.net/auth/2.0',
      'openid.mode': 'checkid_setup',
      'openid.return_to': `${origin}/api/auth?a=callback`,
      'openid.realm': origin,
      'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
      'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
    })
    return Response.redirect(`https://steamcommunity.com/openid/login?${p}`, 302)
  }

  if (a === 'callback') {
    const fail = (c: string) => Response.redirect(`${origin}/?auth_error=${c}`, 302)
    const sp = url.searchParams
    if (sp.get('openid.mode') !== 'id_res' || sp.get('openid.return_to') !== `${origin}/api/auth?a=callback`)
      return fail('invalid')
    const id = sp.get('openid.claimed_id')?.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/)?.[1]
    if (!id) return fail('invalid')
    const check = new URLSearchParams()
    sp.forEach((v, k) => {
      if (k.startsWith('openid.')) check.set(k, v)
    })
    check.set('openid.mode', 'check_authentication')
    const v = await fetch('https://steamcommunity.com/openid/login', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: check,
    })
    if (!/is_valid\s*:\s*true/.test(await v.text())) return fail('invalid')
    try {
      const nonce = sp.get('openid.response_nonce')
      if (nonce && (await redis('SET', 'nonce:' + nonce, '1', 'NX', 'EX', 600)) === null) return fail('replay')
      await redis('SETNX', `bal:${id}`, '0')
    } catch {
      return fail('db')
    }
    const prof = await steamProfile(id)
    return new Response(null, {
      status: 302,
      headers: {
        location: '/',
        'set-cookie': makeCookie({ id, ...prof, exp: Math.floor(Date.now() / 1000) + MAX_AGE }),
      },
    })
  }

  if (a === 'logout')
    return new Response(null, { status: 302, headers: { location: '/', 'set-cookie': clearCookie } })

  if (a === 'me') {
    const s = readSession(req)
    if (!s) return json({ user: null }, 401)
    if (!REDIS_URL() || !REDIS_TOKEN()) return json({ error: 'config', message: 'Не подключена база Redis' }, 500)
    try {
      await redis('SETNX', `bal:${s.id}`, '0')
      const bal = Number(await redis('GET', `bal:${s.id}`)) || 0
      return json({ user: { id: s.id, name: s.name, avatar: s.avatar }, balance: bal, admin: isAdmin(s.id) })
    } catch {
      return json({ error: 'db', message: 'База недоступна' }, 502)
    }
  }

  // Публично: текущий house edge для апгрейдера (глобальный или персональный по ?u=)
  if (a === 'odds') {
    const u = url.searchParams.get('u') || ''
    try {
      let edge = Number(await redis('GET', 'cfg:edge'))
      if (!Number.isFinite(edge)) edge = EDGE_DEFAULT
      if (/^\d{17}$/.test(u)) {
        const pe = await redis('GET', `cfg:odds:${u}`)
        if (pe != null) {
          const n = Number(pe)
          if (Number.isFinite(n)) edge = n
        }
      }
      return json({ edge })
    } catch {
      return json({ edge: EDGE_DEFAULT })
    }
  }

  // Админ: список промокодов
  if (a === 'promos') {
    const s = readSession(req)
    if (!s) return json({ error: 'auth', message: 'Нужен вход' }, 401)
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    try {
      const keys = await scanKeys('promo:*')
      const docs = keys.filter((k) => !k.startsWith('promo:n:') && !k.startsWith('promo:u:'))
      const list = await Promise.all(docs.map(async (k) => {
        const raw = await redis('GET', k)
        if (!raw) return null
        try {
          const p = JSON.parse(String(raw)) as Record<string, unknown>
          const used = Number(await redis('GET', `promo:n:${p.code}`)) || 0
          return { ...p, used }
        } catch { return null }
      }))
      return json({ promos: list.filter(Boolean) })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  return json({ error: 'bad_request' }, 400)
}

export async function POST(req: Request) {
  const url = new URL(req.url)
  const a = url.searchParams.get('a')

  if (!SECRET()) return json({ error: 'config', message: 'Не задан SESSION_SECRET' }, 500)
  if (!REDIS_URL() || !REDIS_TOKEN()) return json({ error: 'config', message: 'Не подключена база Redis' }, 500)

  const s = readSession(req)
  if (!s) return json({ error: 'auth', message: 'Нужен вход' }, 401)

  let body: Record<string, unknown> = {}
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    /* empty */
  }

  // Админ выдаёт DP любому SteamID (деньги только от админа)
  if (a === 'credit') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const targetId = String(body.steamId || '').trim()
    const amount = Number(body.amount)
    if (!/^\d{17}$/.test(targetId)) return json({ error: 'bad_request', message: 'Неверный Steam ID (17 цифр)' }, 400)
    if (!Number.isFinite(amount) || amount === 0) return json({ error: 'bad_request', message: 'Сумма' }, 400)
    try {
      await redis('SETNX', `bal:${targetId}`, '0')
      const next = Number(await redis('INCRBYFLOAT', `bal:${targetId}`, amount))
      if (next < 0) {
        await redis('SET', `bal:${targetId}`, '0')
        return json({ balance: 0, targetId })
      }
      return json({ balance: next, targetId, amount })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Админ: просмотр баланса любого игрока
  if (a === 'balance') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const targetId = String(body.steamId || '').trim()
    if (!/^\d{17}$/.test(targetId)) return json({ error: 'bad_request', message: 'Неверный Steam ID (17 цифр)' }, 400)
    try {
      const bal = Number(await redis('GET', `bal:${targetId}`)) || 0
      return json({ balance: bal, targetId })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Админ: установить баланс игрока точно в указанное значение
  if (a === 'set') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const targetId = String(body.steamId || '').trim()
    const amount = Number(body.amount)
    if (!/^\d{17}$/.test(targetId)) return json({ error: 'bad_request', message: 'Неверный Steam ID (17 цифр)' }, 400)
    if (!Number.isFinite(amount) || amount < 0 || amount > 100_000_000)
      return json({ error: 'bad_request', message: 'Сумма (0..100M)' }, 400)
    try {
      await redis('SET', `bal:${targetId}`, String(Math.round(amount * 100) / 100))
      return json({ balance: amount, targetId })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Админ: глобальный house edge апгрейдера (доля, 0..0.9; 0.02 = 2%)
  if (a === 'odds_set') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const edge = clampEdge(Number(body.edge))
    try {
      await redis('SET', 'cfg:edge', String(edge))
      return json({ ok: true, edge })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Админ: персональный edge для конкретного SteamID (edge=null — сброс к глобальному)
  if (a === 'odds_user') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const targetId = String(body.steamId || '').trim()
    if (!/^\d{17}$/.test(targetId)) return json({ error: 'bad_request', message: 'Неверный Steam ID (17 цифр)' }, 400)
    const raw = body.edge
    try {
      if (raw == null || raw === '') {
        await redis('DEL', `cfg:odds:${targetId}`)
        return json({ ok: true, targetId, edge: null })
      }
      const edge = clampEdge(Number(raw))
      await redis('SET', `cfg:odds:${targetId}`, String(edge))
      return json({ ok: true, targetId, edge })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Админ: создать промокод. type: 'dp' (amount = DP) | 'skin' (amount = ~USD)
  if (a === 'promo_create') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const code = String(body.code || '').trim().toUpperCase()
    const type = String(body.type || '')
    const amount = Number(body.amount)
    const maxUses = Math.floor(Number(body.maxUses))
    const perUser = Math.floor(Number(body.perUser))
    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) return json({ error: 'bad_request', message: 'Код: 3–24 символа A-Z 0-9 _ -' }, 400)
    if (type !== 'dp' && type !== 'skin') return json({ error: 'bad_request', message: 'Тип: dp или skin' }, 400)
    if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) return json({ error: 'bad_request', message: 'Сумма' }, 400)
    if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 100000) return json({ error: 'bad_request', message: 'Макс. активаций 1..100000' }, 400)
    if (!Number.isInteger(perUser) || perUser < 1 || perUser > 1000) return json({ error: 'bad_request', message: 'На игрока 1..1000' }, 400)
    try {
      const exists = await redis('GET', `promo:${code}`)
      if (exists) return json({ error: 'exists', message: 'Такой код уже есть' }, 409)
      const doc = { code, type, amount, maxUses, perUser, active: true, createdAt: new Date().toISOString(), createdBy: s.id }
      await redis('SET', `promo:${code}`, JSON.stringify(doc))
      await redis('SET', `promo:n:${code}`, '0')
      return json({ ok: true, promo: doc })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Админ: вкл/выкл промокод
  if (a === 'promo_toggle') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const code = String(body.code || '').trim().toUpperCase()
    try {
      const raw = await redis('GET', `promo:${code}`)
      if (!raw) return json({ error: 'not_found', message: 'Код не найден' }, 404)
      const p = JSON.parse(String(raw)) as Record<string, unknown>
      p.active = !p.active
      await redis('SET', `promo:${code}`, JSON.stringify(p))
      return json({ ok: true, code, active: p.active })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Админ: удалить промокод
  if (a === 'promo_delete') {
    if (!isAdmin(s.id)) return json({ error: 'forbidden', message: 'Только админ' }, 403)
    const code = String(body.code || '').trim().toUpperCase()
    try {
      await redis('DEL', `promo:${code}`, `promo:n:${code}`)
      const ukeys = await scanKeys(`promo:u:${code}:*`)
      if (ukeys.length) await redis('DEL', ...ukeys)
      return json({ ok: true, code })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Игрок: активировать промокод (любой залогиненный)
  if (a === 'promo_redeem') {
    const code = String(body.code || '').trim().toUpperCase()
    if (!code) return json({ error: 'bad_request', message: 'Укажите код' }, 400)
    try {
      const raw = await redis('GET', `promo:${code}`)
      if (!raw) return json({ error: 'not_found', message: 'Промокод не найден' }, 404)
      const p = JSON.parse(String(raw)) as { type: string; amount: number; maxUses: number; perUser: number; active: boolean }
      if (!p.active) return json({ error: 'inactive', message: 'Промокод неактивен' }, 403)

      const usedTotal = Number(await redis('GET', `promo:n:${code}`)) || 0
      if (usedTotal >= p.maxUses) return json({ error: 'exhausted', message: 'Лимит активаций исчерпан' }, 409)

      const uKey = `promo:u:${code}:${s.id}`
      const usedBy = Number(await redis('INCR', uKey)) || 0
      if (usedBy > p.perUser) {
        await redis('DECR', uKey)
        return json({ error: 'per_user', message: `Лимит на игрока: ${p.perUser}` }, 409)
      }
      await redis('INCR', `promo:n:${code}`)

      if (p.type === 'dp') {
        await redis('SETNX', `bal:${s.id}`, '0')
        const balance = Number(await redis('INCRBYFLOAT', `bal:${s.id}`, p.amount))
        return json({ ok: true, reward: { type: 'dp', amount: p.amount }, balance })
      }
      return json({ ok: true, reward: { type: 'skin', usd: p.amount } })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  // Изменение баланса текущего игрока (кейсы / продажа)
  if (a === 'delta') {
    const amount = Number(body.amount)
    if (!Number.isFinite(amount) || amount === 0) return json({ error: 'bad_request', message: 'Сумма' }, 400)
    try {
      await redis('SETNX', `bal:${s.id}`, '0')
      const cur = Number(await redis('GET', `bal:${s.id}`)) || 0
      if (amount < 0 && cur + amount < -0.001) {
        return json({ error: 'funds', message: 'Недостаточно DP', balance: cur }, 402)
      }
      const next = Number(await redis('INCRBYFLOAT', `bal:${s.id}`, amount))
      if (next < 0) {
        await redis('SET', `bal:${s.id}`, '0')
        return json({ balance: 0 })
      }
      return json({ balance: next })
    } catch (e: any) {
      return json({ error: 'db', message: e?.message || 'База недоступна' }, 502)
    }
  }

  return json({ error: 'bad_request' }, 400)
}

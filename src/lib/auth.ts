export type User = { id: string; name: string; avatar: string }
export type AuthState = { status: 'loading' } | { status: 'out'; error?: string } | { status: 'in'; user: User; balance?: number }

export async function fetchMe(): Promise<AuthState> {
  try {
    const r = await fetch('/api/auth?a=me', { credentials: 'include' })
    if (!r.ok) return { status: 'out' }
    const j = await r.json()
    if (j.user) return { status: 'in', user: { id: j.user.id, name: j.user.name, avatar: j.user.avatar }, balance: j.balance }
    return { status: 'out' }
  } catch { return { status: 'out' } }
}
export function loginUrl() { return '/api/auth?a=login' }
export function logout() { return fetch('/api/auth?a=logout', { credentials: 'include', method: 'POST' }) }
export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false
  const raw = (import.meta as any).env?.VITE_ADMIN_STEAM_IDS || ''
  return raw.split(/[,\s]+/).map((s: string) => s.trim()).filter(Boolean).includes(user.id)
}
export async function emitEvent(event: string, data: Record<string, unknown>, eventId?: string) {
  const id = eventId || `${event}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  try {
    await fetch('/api/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify({ event, event_id: id, data }),
    })
  } catch (e) { console.warn('emitEvent failed', e) }
  return id
}

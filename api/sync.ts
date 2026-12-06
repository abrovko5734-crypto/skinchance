export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  const secret = process.env.N8N_WEBHOOK_SECRET
  const webhookUrl = process.env.N8N_WEBHOOK_URL
  if (!secret || !webhookUrl) return new Response(JSON.stringify({ error: 'n8n not configured' }), { status: 503 })
  let body: any
  try { body = await req.json() } catch { return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 }) }
  if (!body?.event || !body?.event_id) return new Response(JSON.stringify({ error: 'Missing event or event_id' }), { status: 400 })
  try {
    const r = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-SkinChance-Token': secret },
      body: JSON.stringify(body),
    })
    if (!r.ok) return new Response(JSON.stringify({ error: 'n8n upstream error', status: r.status }), { status: 502 })
    return new Response(JSON.stringify({ ok: true }), { status: 200 })
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || 'n8n unreachable' }), { status: 502 })
  }
}

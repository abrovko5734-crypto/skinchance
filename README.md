# SkinChance Premium v2 — Factory New CS2 Skins

Полностью переработанный премиальный магазин FN-скинов.

## Что сделано

- **Premium UI**: тёмная тема, glassmorphism, градиенты, Framer Motion
- **Валюты UAH / RUB / USD** с live-курсами (open.er-api.com) + кеш + fallback
- **Каталог только Factory New**
- **Skin Lab** вместо Clover (уровни, XP, daily, достижения)
- **Промокод Start2027** (скин ≈ 45 UAH)
- **n8n + Google Sheets** через `/api/sync` и workflow JSON
- **Личный кабинет** и **админ-панель**
- Steam OpenID auth сохранён

## Запуск

```bash
npm install
npm run dev
# production
npm run build
```

## Vercel env

| Variable | Описание |
|----------|----------|
| `SESSION_SECRET` | ≥32 random bytes |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash token |
| `N8N_WEBHOOK_URL` | Production webhook URL n8n |
| `N8N_WEBHOOK_SECRET` | Same as in n8n Code node |
| `VITE_ADMIN_STEAM_IDS` | SteamID64 admins |
| `ADMIN_STEAM_IDS` | Server-side same |

## n8n + Google Sheets

1. Import `skinchance-n8n-google-sheets.json`
2. Set `EXPECTED_SECRET` in Code node
3. Set Google Spreadsheet ID
4. Create sheets: Users, Orders, Transactions, PromoCodes, PromoRedemptions, Skins, Analytics
5. Activate workflow, copy webhook URL → Vercel env

## Промо Start2027

Награда — один доступный FN-скин стоимостью около 45 UAH (пересчёт по курсу).  
Повторная активация одним пользователем блокируется.  
Полное управление лимитами — через лист PromoCodes в Sheets.

## Платежи

Сейчас demo-подтверждение + событие в n8n.  
Для боя подключите Fondy/LiqPay/Stripe и вызывайте `emitEvent('order.paid')` только после webhook оплаты.

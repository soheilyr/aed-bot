# AED acquisition calculator bot

Private Persian Telegram bot that compares buying AED directly with buying USDT in Toman and
converting it to AED, builds customer selling prices, and keeps a history in SQLite.

Node.js 22.12+, grammY, Prisma + SQLite, Zod, Decimal.js, Vitest.

## 1. Configure

1. Create a bot with [@BotFather](https://t.me/BotFather) and copy the token.
2. Find your numeric Telegram ID. If you don't know it, put any number in `ADMIN_TELEGRAM_IDS`,
   start the bot and message it: the rejection shows your ID.
3. Create `.env`:

```bash
cp .env.example .env
nano .env          # BOT_TOKEN, ADMIN_TELEGRAM_IDS
```

## 2. Install, test, run

```bash
npm ci
npm run setup      # prisma generate + apply migrations
npm test
npm start
```

If Telegram is blocked where the server is, host it elsewhere or set `PROXY_URL` to an HTTP proxy.
`npm ci` also downloads engine files from `binaries.prisma.sh`, which must be reachable.

## 3. Deploy

Run **one** instance per bot token.

### PM2

```bash
npm ci && npm run setup && npm test
sudo npm i -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup        # run the command it prints
pm2 logs aed-bot
```

Update: `git pull && npm ci && npm run setup && pm2 restart aed-bot` (or copy the new files instead of `git pull`).

### Docker

```bash
docker compose up -d --build
docker compose ps          # "healthy" after about 30 seconds
docker compose logs -f bot
docker compose down        # keeps the database volume
```

Backup:

```bash
docker compose stop
docker compose cp bot:/app/data ./backup
docker compose start
```

Without Docker, stop the bot and copy `data/bot.db`.

## Using the bot

Fastest: send `82000 300000 3.6725` (AED price, USDT price, AED per USDT) in one message.

Commands: `/start /compare /quote /history /last /export /reset /settings /help /cancel`.
`/reset` deletes **your own** history after confirmation.

## Calculation rules

| Item | Rule |
|---|---|
| Direct cost per AED | price × (1 + commission %) |
| Net AED | (USDT − network fee) × rate × (1 − conversion fee %) |
| USDT spend | USDT × price × (1 + purchase fee %) + fixed costs |
| USDT cost per AED | spend ÷ net AED |
| Savings for N AED | cost of exactly N AED by each route, compared |
| Selling price | cost per AED + profit (or × (1 + %)), rounded **up** to a whole Toman |
| Total payment | selling price × quantity |
| Gross profit | total payment − cost of that quantity |

- Network fee and fixed costs apply to the USDT route only. When either is non-zero the cost per AED
  depends on trade size, so the bot asks how much USDT you are buying. Savings lines and customer
  quotes are then computed for their own quantity.
- Quick mode assumes zero fees. Advanced mode (Settings) asks about fees every time.
- Inputs are always in Toman; the Rial setting changes display only. CSV values are in Toman,
  timestamps in UTC.
- Arithmetic uses Decimal.js (40 significant digits). Rounding happens at display, except the
  selling price. Values are stored as strings.
- `82.000` is rejected for money fields because it is ambiguous.

## Operations

- Logs are JSON lines on stdout/stderr; bot tokens are redacted and message contents are not logged.
- Health: `data/heartbeat` is refreshed every 30 s while Telegram and the database respond.
  `node scripts/healthcheck.js` exits non-zero when it is stale.
- Crashes exit the process so PM2 or Docker restarts it. Telegram rate limits and server errors are retried.
- Access: allowlist only, private chats only, callback payloads validated, history scoped per user.

## Layout

```
src/bot/          handlers, keyboards, conversations (state machine), middleware, messages
src/modules/      calculator, comparison, quotation, history, settings
src/services/     session store, health monitor
src/database/     Prisma client
src/config/       environment validation
prisma/           schema and migrations
tests/            unit and end-to-end tests
```

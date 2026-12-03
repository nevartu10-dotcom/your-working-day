# Valtra App – market price service (Cloudflare)

The app and the price service run as **one Cloudflare Worker** (`your-working-day`), configured by
`wrangler.jsonc` in the repo root and deployed automatically by Cloudflare on every push to `main`.

- Static files (the app) are served as Worker assets.
- `GET /markets` returns prices + shared daily history (code: `worker/market-worker.js`).
- A daily cron (22:30 UTC) fetches settlement prices from API Ninjas and stores them in KV, so the
  trend line grows every day even if nobody opens the app.
- On first run it backfills **12 months of daily closing prices** from Yahoo Finance (front-month futures:
  ZW=F, ZO=F, ZC=F, ZS=F, HO=F, BZ=F), converted with each day's ECB rate. If Yahoo fails it retries every 6 h.
  Force a reload with `/markets?backfill=1`.
- Prices are converted to €/t (grains), €/l (heating oil) and €/bbl (Brent) with ECB rates (Frankfurter).
- The API key never reaches the phones.

## One manual step: the API key
Cloudflare dashboard → Workers & Pages → **your-working-day** → *Settings* → *Variables and secrets* → **Add**
→ type **Secret**, name `API_NINJAS_KEY`, value = your key from https://api-ninjas.com → Deploy.

Check: https://your-working-day.nevartu10.workers.dev/markets should return JSON with prices.

The KV namespace (`MARKET_KV`) is created automatically on deploy. About 6 API calls per refresh keeps the
service well within the API Ninjas free plan (3,000 calls/month; non-commercial use).

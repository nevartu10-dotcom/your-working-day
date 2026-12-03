# Valtra App – market price Worker (Cloudflare)

A small Cloudflare Worker that:
- keeps the API Ninjas key secret (it is never sent to phones),
- fetches the latest settlement prices **once a day** (cron) and stores them in KV, so every
  user gets the same complete daily trend line, even if they do not open the app,
- converts prices to €/t (grains), €/l (heating oil) and €/bbl (Brent) with ECB rates,
- serves everything at `GET /markets` with CORS for the app.

Uses 6 API calls per refresh. With the daily cron plus refreshes when data is older than 3 hours, it stays
well within the API Ninjas free plan (3,000 calls/month). The free plan is for non-commercial use.

## Deploy from the Cloudflare dashboard (no tools needed)

1. **API key**: create a free account at https://api-ninjas.com and copy your API key.
2. **KV storage**: Cloudflare dashboard → *Storage & databases* → *KV* → **Create** → name it `valtra-app-markets`.
3. **Worker**: *Workers & Pages* → **Create** → *Worker* → start from "Hello World" → name it `valtra-app-markets` → **Deploy**.
4. **Code**: open the Worker → **Edit code** → replace everything with the contents of `market-worker.js` → **Deploy**.
5. **KV binding**: Worker → *Settings* → *Bindings* → **Add** → *KV namespace* → variable name `MARKET_KV`, namespace `valtra-app-markets`.
6. **Variables**: Worker → *Settings* → *Variables and secrets* → **Add**:
   - `API_NINJAS_KEY` – type **Secret** – your API key
   - `ALLOWED_ORIGIN` – type Text – `https://nevartu10-dotcom.github.io` (optional; default allows any site)
7. **Daily schedule**: Worker → *Settings* → *Trigger events* → **Add** → *Cron trigger* → `30 22 * * *` (22:30 UTC, after US settlements).
8. **Test**: open `https://valtra-app-markets.<your-subdomain>.workers.dev/markets` in a browser – you should see JSON with prices.
9. **Connect the app**: put that address (without `/markets`) in `js/config.js` → `MARKET_SERVER`, commit and push.
   Alternatively enter it in the app: *Prices → Markets → Market data settings*.

## Deploy with Wrangler (CLI alternative)

```bash
cd worker
npx wrangler login
npx wrangler kv namespace create MARKET_KV     # paste the id into wrangler.toml
npx wrangler secret put API_NINJAS_KEY
npx wrangler deploy
```

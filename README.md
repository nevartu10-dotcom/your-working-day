# Valtra App – Your Working Day

A mobile PWA that supports the farmer through the whole working day, from the morning routine to bedtime.
It has no build step: plain HTML, CSS and JavaScript modules, so it can be hosted straight from GitHub Pages.

## Tabs (bottom bar, scrolls sideways)

| Tab | Subpages (scrollable bar above the tabs) | What it does |
|---|---|---|
| **Today** | My day · Reminders · Routines | One scrolling page: greeting, sunrise/sunset, weather at your location (rain over the last 3 days and the next rain within 3 days), morning/evening checklist, today's and overdue tasks, reminders, service due, active geofences, farming news for your home country, day summary (tasks done, hours, unbilled €) and a bedtime countdown |
| **My farm** | Map · Fields · Tractors · Implements · Find my implement · Training | Map of fields (draw them by tapping, area is calculated in ha), tractors and implements; mark where an implement was left; find it again with a distance/compass arrow and Google Maps navigation; short training courses with a quiz and a printable certificate |
| **Tasks** | List · Map | Task cards with field, location pin, customer, job to invoice, quantity / area / hours (with a start/stop timer), materials produced (e.g. 40 round bales), notes. "Send invoice" creates an invoice and opens an email to the customer. Tasks appear as pins on the map |
| **Weather** | Now · Forecast · Spraying | Tap anywhere on the map: current weather, rain for the last 3 days, first rain in the next 3 days, a 7-day forecast, 24 h hourly forecast, and a 48 h spraying-conditions guide |
| **Invoicing** | Invoices · Jobs & prices · Customers · My company | Jobs priced per unit, by area (ha) or by time (h); materials with prices; customers with contact, address, business ID and e-invoice details; invoices with VAT, Finnish reference number, email, copy, print/PDF and paid status |
| **Geofence** | Map · Areas · Event log | Circle or drawn areas; for each, choose an alarm on entering, exiting or both. A full-screen pop-up, vibration and sound go off when you cross the line |
| **Service** | Service · Fuel log · Spare parts | Service reminders by engine hours and/or days, fuel log with l/h consumption, parts webshop link, a parts list emailed to your dealer |
| **Prices** | Markets · My prices | **Markets:** today's settlement price for wheat, oats, corn, soybeans, heating oil (a diesel reference) and Brent, in €/t or €/l, with daily change, 52-week range and a trend line (1 M / 3 M / 1 Y / All). **My prices:** your own buyer offers (barley, rapeseed, milk…) with the same trend charts. The Today page shows a market-price card |
| **Places** | Map · List | Saved important locations (dryer, storage, fuel, dealer, buyer, water point, gates…) with one-tap navigation |
| **Logbook** | Work hours · Spraying · Notes | Clock in/out, weekly and monthly hours, plant-protection spraying records, notes; CSV export |

The **top bar** has the name and slogan, notifications (bell) and the profile/settings page (name, birthday, gender, home address, language FI/EN, wake-up and bedtime, backup export/import).

## Data & services
- All user data is stored **only on the device** (localStorage). Use *Profile → Export backup* to save a copy.
- Weather: [Open-Meteo](https://open-meteo.com) (free, no key). Address lookup: OpenStreetMap Nominatim. Map: OpenStreetMap and Esri satellite tiles via Leaflet.
- News: Google News RSS search via rss2json (free tier, limited requests per day).
- Market prices: served by a small Cloudflare Worker (`worker/`, see `worker/README.md`) that holds the API key, records one price per day and keeps the shared history. Without the Worker the app can also call [API Ninjas](https://api-ninjas.com) Commodity Price API with the user's own free API key (free plan = last daily settlement, personal non-commercial use, attribution required). These are US futures (CBOT/NYMEX) converted to EUR with ECB rates from [Frankfurter](https://frankfurter.dev). The 12-month history is backfilled once from Yahoo Finance daily closes (unofficial, personal-use data) and then extended every day. Barley, rapeseed and Finnish milk are not available there and are tracked under *My prices*.

## Known limits of a web app
- Geofence alarms and reminders only run **while the app is open** (also with the screen dimmed on most phones). A browser cannot track location in the background; a native app would be needed for that.
- The "Find my implement" compass arrow needs a phone with a compass sensor; iPhone may ask for motion permission.
- The training courses are **sample content** and should be replaced with official material.

## Run locally
```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Hosting on Cloudflare (current)
The app runs at **https://your-working-day.nevartu10.workers.dev**. Cloudflare deploys every push to `main`
using `wrangler.jsonc`: the app files are served as static assets and `/markets` is the price service
(`worker/`). Files listed in `.assetsignore` are not published. See `worker/README.md` for the API key step.

## Publish with GitHub Pages (alternative)
Settings → Pages → *Deploy from a branch* → `main` / root. The app will be at `https://<user>.github.io/your-working-day/`.
When you change files, bump `VERSION` in `sw.js` so installed apps fetch the new version.

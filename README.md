<div align="center">

# 🏪 Shopfront Builder

**Describe your small business in one sentence — AI builds a mobile mini-shop with products, prices, checkout and a QR code in under two minutes.**

[![CI](https://github.com/LibertyMrape/shopfront-builder/actions/workflows/ci.yml/badge.svg)](https://github.com/LibertyMrape/shopfront-builder/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-80%20unit%20%2B%205%20e2e-22c55e)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**[▶ Try the live demo](https://shopfront-builder.vercel.app)**

<img src="docs/screenshots/01-landing.png" width="230" alt="Landing page" />
<img src="docs/screenshots/07-storefront.png" width="230" alt="Generated storefront" />
<img src="docs/screenshots/10-pin-confirm.png" width="230" alt="Mobile-money PIN confirmation" />

</div>

---

## The problem

Across Africa, most small businesses — the vegetable seller, the salon, the phone-repair kiosk — sell through WhatsApp messages and word of mouth. Building an online shop means a developer, a monthly fee, a card-payment gateway and a laptop. Meanwhile their customers already live inside **mobile super apps** and pay with **mobile money**.

**Shopfront Builder** is an independent concept for that gap: a mini-app that turns a one-line description like

> *"I sell fresh vegetables and eggs in Harare, delivery on weekends"*

into a working, shareable shop — named, themed, stocked with a priced catalogue, opening hours and delivery options — that customers can order from and pay with a (simulated) mobile-money PIN flow.

## Features

**For the owner**
- ✨ **AI generation** from a sentence *or* a 4-step guided wizard (business type → location → products → fulfilment)
- 🎨 Generated **name, tagline, colour theme, categories, products with descriptions & suggested prices**, opening hours and delivery options
- 💱 **USD + local currency** (ZiG, ZAR, ZMW, KES, NGN, GHS, UGX, TZS, BWP, MZN, MWK) with an owner-editable exchange rate
- 📝 **Admin editor** — edit every field, add/remove products & categories, toggle stock, set hours and delivery fees, pick a theme
- 🚀 **Publish** to a public page at `/s/[slug]` with a **QR code** (downloadable SVG), copyable link and **WhatsApp share**
- 📦 **Orders dashboard** — revenue stats, filters, and an awaiting payment → paid → preparing → ready → completed workflow
- 👤 **Owner accounts** — email and password sign-up, a My shops page, and in-app account deletion
- 💵 **Payments** — each shop chooses cash and/or EcoCash to its own number; the owner confirms each payment

**For the customer**
- 📱 Mobile-first storefront with search, category chips, “open now” badge and a sticky cart
- 🔁 One-tap **USD ↔ local currency** toggle
- 🛵 Pickup or delivery checkout with server-side price validation
- 💵 Pay in **cash** on collection or delivery, or by **EcoCash** to the shop's number with the SMS confirmation code, and get an **order reference** (`SF-7K2Q9M`)
- 💬 “Send order on WhatsApp” deep link to the shop owner

**Engineering**
- Works **with zero API keys** — a deterministic offline generator with 6 business templates powers the demo
- **OpenAI** used automatically when `OPENAI_API_KEY` is set; output is **validated with zod**, repaired once, and falls back to offline on any failure
- Strict TypeScript, zod validation on every API boundary, integer-cents money maths
- 80 Vitest unit tests + Playwright end-to-end tests of **sign up → create → publish → buy → confirm payment → fulfil** and account deletion
- GitHub Actions CI: lint, typecheck, unit tests, build, e2e

## Screenshots

All screenshots are real captures of the running app in an iPhone 13 viewport, produced by [`scripts/screenshots.ts`](scripts/screenshots.ts).

| Describe | Guided wizard | Editor | Products |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/02-describe.png" width="190" alt="Describe your business" /> | <img src="docs/screenshots/03-wizard.png" width="190" alt="4-step wizard" /> | <img src="docs/screenshots/04-editor-details.png" width="190" alt="Admin editor" /> | <img src="docs/screenshots/05-editor-products.png" width="190" alt="Product editor" /> |
| **Publish & QR** | **Storefront** | **Cart in local currency** | **Checkout** |
| <img src="docs/screenshots/06-share-qr.png" width="190" alt="QR code and share" /> | <img src="docs/screenshots/07-storefront.png" width="190" alt="Storefront" /> | <img src="docs/screenshots/08-cart-local-currency.png" width="190" alt="Cart in ZiG" /> | <img src="docs/screenshots/09-checkout.png" width="190" alt="Checkout" /> |
| **PIN confirmation** | **Order confirmed** | **Orders dashboard** | |
| <img src="docs/screenshots/10-pin-confirm.png" width="190" alt="PIN pad" /> | <img src="docs/screenshots/11-order-confirmed.png" width="190" alt="Order reference" /> | <img src="docs/screenshots/12-orders-dashboard.png" width="190" alt="Orders dashboard" /> | |

## Architecture

```mermaid
flowchart LR
    subgraph Client["📱 Mobile web (super-app mini-app)"]
        Create["/create<br/>describe or 4-step wizard"]
        Admin["/admin/[id]<br/>editor · share · orders"]
        Shop["/s/[slug]<br/>storefront · cart"]
        Checkout["/s/[slug]/checkout<br/>PIN mock"]
    end

    subgraph Server["⚙️ Next.js App Router (route handlers + RSC)"]
        GenAPI["POST /api/generate"]
        ShopAPI["PUT /api/shops/[id]<br/>POST …/publish"]
        PayAPI["POST /api/s/[slug]/checkout"]
        Gen{"generateShopDraft()"}
        Offline["Offline generator<br/>6 templates · seeded RNG"]
        OpenAI["OpenAI JSON mode<br/>+ zod validation & repair"]
        Pricing["priceCart() · prepareOrder()<br/>simulated mobile money"]
        Store[("JSON store<br/>atomic writes · write queue")]
    end

    Create --> GenAPI --> Gen
    Gen -- "OPENAI_API_KEY set" --> OpenAI
    Gen -- "no key / failure" --> Offline
    OpenAI -. "fallback" .-> Offline
    Gen --> Store
    Admin --> ShopAPI --> Store
    Shop --> Checkout --> PayAPI --> Pricing --> Store
    Admin -. "orders" .-> Store
```

| Path | Responsibility |
|---|---|
| `src/lib/schema.ts` | zod schemas — the single contract for shops, products, hours, delivery, checkout |
| `src/lib/generator/` | `offline.ts` (templates + deterministic RNG), `openai.ts` (prompt, zod validation, repair), `regions.ts` (city → country, currency, timezone) |
| `src/lib/cart.ts`, `money.ts` | integer-cents pricing, rounding of suggested prices, currency formatting |
| `src/lib/checkout.ts`, `payment.ts` | server-side order pricing, payment-method checks and order references |
| `src/lib/auth.ts`, `owner.ts` | owner accounts (scrypt passwords, hashed session tokens) and shop ownership |
| `mobile/` | Capacitor shell that publishes the website as an App Store and Google Play app |
| `src/lib/store.ts` | async JSON-file repository (swap-ready for SQLite/Postgres) |
| `src/app/` | App Router pages and API route handlers |

## Quickstart

Requires Node.js 20+ (developed on Node 22, Windows 11 and Linux CI).

```bash
git clone https://github.com/LibertyMrape/shopfront-builder.git
cd shopfront-builder
npm install
npm run dev
```

Open <http://localhost:3000> (use your browser's mobile device mode for the intended experience).

- Create an account from **Build my shop**, then build and publish a shop.
- With `DEMO_MODE=true`, the first request **auto-seeds 3 demo shops** with sample orders (a Harare grocery, a Lusaka phone-repair shop and a Nairobi fashion boutique), and **Owner view** next to each opens its editor (demo owner key: `demo`). Leave demo mode off for real merchants.
- Reset the data at any time with `npm run seed`.

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run lint` / `npm run typecheck` | ESLint (zero warnings) / `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run build && npm run test:e2e` | Production build + Playwright e2e (starts its own server on :3100) |
| `npm run seed` | Reset the JSON database to the demo shops |
| `npm run screenshots` | Re-capture README screenshots from a running app (`BASE_URL`, default `http://localhost:3000`) |

> First-time e2e on a new machine: `npx playwright install chromium`.

## Environment variables

Everything is optional — copy `.env.example` to `.env.local` to customise.

| Variable | Default | Purpose |
|---|---|---|
| `OPENAI_API_KEY` | *(unset)* | Enables AI generation via OpenAI. Unset = offline generator. |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model used for generation. |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible endpoint. |
| `AI_PROVIDER` | *(unset)* | Set to `offline` to force the template generator. |
| `DATABASE_URL` | *(unset)* | Postgres connection string (Neon). When set, data is stored in Postgres instead of the JSON file. `STORE=file` forces the file store. |
| `DATA_DIR` | `./.data` (`/tmp/shopfront-data` on Vercel) | Folder for `db.json`. |
| `SEED_ON_EMPTY` | on in demo mode | Set `true`/`false` to force seeding the demo shops into an empty database. |
| `DEMO_MODE` | *(unset)* | `true` shows the demo shops and their shared owner links. Never set it for real merchants. |
| `SUPPORT_EMAIL` | *(unset)* | Contact address on the Support, Privacy and Terms pages. Both app stores require one. |
| `NEXT_PUBLIC_APP_NAME` | `ShopFrontier` | Name shown in the app and browser tab. |
| `PUBLIC_BASE_URL` | derived from request | Base URL used in share links and QR codes. |
| `INSECURE_COOKIES` | *(unset)* | `true` only when serving production over plain HTTP on a non-localhost host. |

## How the AI generation works

1. **Input** — either free text, or wizard answers converted into a description plus *hints* (business type, name, city, fulfilment).
2. **Provider selection** — `generateShopDraft()` uses OpenAI when `OPENAI_API_KEY` is set, otherwise the offline generator.
3. **OpenAI path** — a system prompt describes the exact JSON contract; the model runs in JSON mode. The response is parsed and validated against a zod schema (`aiShopSchema`). If validation fails, the zod issues are sent back to the model **once** to self-repair. The validated output is then normalised into the app's strict, id-based `ShopDraft` (slugged ids, prices rounded to shelf-friendly values, region → currency/timezone) and validated again. Any error — network, timeout, invalid output — **falls back to the offline generator**, so shop creation never fails.
4. **Offline path** — deterministic and key-free:
   - *Classify* the business by keyword scoring across 6 templates (grocery, salon, hardware, food vendor, clothing, phone repair).
   - *Locate* it by matching ~50 African cities to country, currency, timezone and a price-level factor.
   - *Select* only the catalogue categories the owner mentioned (e.g. “vegetables and eggs” → *Fresh Vegetables* + *Eggs & Dairy*), topping up to at least 6 products.
   - *Extract* explicit details: a quoted/“called …” shop name, WhatsApp number, “free delivery”, “weekends”, “pickup only”.
   - *Choose* name pattern, tagline and theme with a PRNG seeded by a hash of the description — **same input, same shop**, which keeps tests and demos stable.
5. **Owner in the loop** — every generated field is editable before publishing; suggested prices are shown in USD with the local equivalent.

## Deploying to Vercel

**Live demo: https://shopfront-builder.vercel.app**

The app deploys to Vercel as-is (`npm run build`, no config needed). Serverless instances don't share a filesystem, so when `DATABASE_URL` is set (e.g. a free Neon Postgres database added from the Vercel Marketplace) the store keeps its JSON document in a single Postgres row with optimistic concurrency (a version counter), so writes from different instances never clobber each other. Without `DATABASE_URL` it uses the local JSON file, which is what dev and tests use. Set `OPENAI_API_KEY` to enable AI generation.

## Security notes

- Owners sign in with email and password. Passwords are stored as **scrypt** hashes; sessions are random tokens in an **httpOnly, SameSite=Lax cookie**, and only a SHA-256 of each token is stored. Sign-in, sign-up and checkout are rate limited per connection.
- Shops made before accounts existed keep the older per-shop owner-key cookie until they are moved to an account.
- Deleting an account removes its sessions, shops and those shops' orders.
- All prices and totals are **recomputed on the server** from the catalogue; the checkout schema is strict and rejects client-supplied totals.
- The app never handles wallet PINs or card details. Customers pay the shop directly and the owner confirms the payment.

## Mobile apps

`mobile/` wraps the live website in a native shell with [Capacitor](https://capacitorjs.com), so one codebase serves the web, Google Play and the App Store, and web deploys update the apps. See [`mobile/README.md`](mobile/README.md) for builds, signing and store submission.

## Roadmap

- [ ] Automatic EcoCash payment confirmation through a merchant API
- [ ] Password reset by email, multi-staff accounts
- [ ] Database adapter (Postgres/Turso) and image uploads for products
- [ ] Live exchange rates with owner override
- [ ] Order notifications to the owner via WhatsApp Business API / SMS
- [ ] Stock quantities and low-stock alerts
- [ ] Offline-first PWA for low-connectivity areas
- [ ] Localisation (Shona, Ndebele, Swahili, Zulu, French, Portuguese)

## Disclaimer

Shopfront Builder is an independent, open-source concept for African SMEs and super apps. It is not affiliated with or endorsed by any mobile network operator, wallet provider or super-app vendor. Exchange rates in the templates are indicative only.

## Author

**Liberty Murape** — full-stack developer building products for African small businesses.

- GitHub: [@LibertyMrape](https://github.com/LibertyMrape)

If this project is useful or interesting to you, a ⭐ helps a lot.

## License

[MIT](LICENSE) © 2026 Liberty Murape

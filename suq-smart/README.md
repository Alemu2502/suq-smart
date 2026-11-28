# SuqSmart (ሱቅ ስማርት) — Offline-First Retail POS and Telegram Reports

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=flat&logo=next.js)](https://nextjs.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Hono-F38020?style=flat&logo=cloudflare)](https://workers.cloudflare.com/)
[![Neon PostgreSQL](https://img.shields.io/badge/Neon-Serverless_Postgres-00E599?style=flat&logo=postgresql)](https://neon.tech/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x_Strict-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![PWA Ready](https://img.shields.io/badge/PWA-Cross_Platform-047857?style=flat&logo=pwa)](https://web.dev/progressive-web-apps/)
[![Telegram Bot](https://img.shields.io/badge/Telegram_Bot-@suqsmart__addis__bot-24A1DE?style=flat&logo=telegram)](https://t.me/suqsmart_addis_bot)

> **Production-grade, offline-first Point of Sale (POS), Dubie/Bidr credit ledger, and Telegram daily/weekly business report engine engineered specifically for Ethiopian retail merchants.** Built to withstand intermittent 2G/3G connectivity, frequent power fluctuations, and bilingual retail operations in **Amharic (አማርኛ), Afaan Oromoo, Tigrinya (ትግርኛ), and English**.

---

## 1. Full-Stack Edge Architecture

SuqSmart couples a zero-`localStorage` PWA client deployed on **Netlify** with an ultra-low latency serverless edge API running on **Cloudflare Workers** powered by **Hono** and **Neon Serverless PostgreSQL**.

```mermaid
flowchart TD
    subgraph Client["Merchant Device (Offline-First PWA on Netlify)"]
        UI["5 Touch-First Tabs (Sell / Dubie / Stock / Reports / Profile)"]
        PWA["PWA Install (1-Click Android/Chrome + 2-Step iOS Safari)"]
        Crypto["Cryptographic RBAC (Web Crypto SHA-256 + Salt/Pepper)"]
        IDB[("IndexedDB Queue & Storage (idbStorage.ts)")]
        Outbox["Outbox Event Queue (syncEngine.ts)"]
        
        UI --> Crypto
        Crypto --> IDB
        UI --> IDB
        IDB --> Outbox
        UI -.-> PWA
    end

    subgraph Network["Network Layer (Auto-Reconnection & Reporting)"]
        OnlineCheck{"Online & API Configured?"}
        Outbox --> OnlineCheck
    end

    subgraph Cloudflare["Edge Gateway (Cloudflare Workers)"]
        Hono["Hono Framework API Router"]
        SecurityMW["Security Headers + Dynamic Origin CORS"]
        ZodVal["Zod Strict Schema Validation"]
        SyncCtrl["POST /api/sync/push"]
        TgCtrl["POST /api/telegram/webhook"]
        AiCtrl["POST /api/ai/scan-ledger"]
        
        OnlineCheck -- "Batched Push (Device ID)" --> SecurityMW
        SecurityMW --> Hono
        Hono --> ZodVal
        ZodVal --> SyncCtrl
        Hono --> TgCtrl
        Hono --> AiCtrl
    end

    subgraph Telegram["Telegram Bot Platform"]
        Bot["@suqsmart_addis_bot (12 commands, 4 languages)"]
        TgCtrl -.-> Bot
    end

    subgraph Neon["Data Layer (Neon Serverless PostgreSQL)"]
        Tx["ACID Database Transaction"]
        EventDedupe[("processed_outbox_events (ON CONFLICT DO NOTHING)")]
        RelationalTables[("shops, products, sales, customers, expenses, payment_verifications, telegram_chat_settings, telegram_pending_links")]
        
        SyncCtrl --> Tx
        TgCtrl --> Tx
        Tx --> EventDedupe
        EventDedupe -- "If Event Not Processed" --> RelationalTables
    end
```

---

## 2. Senior Reference Implementation Highlights

The codebase is engineered to senior architectural standards with crisp, high-signal JSDoc comments documenting five non-obvious engineering decisions:

1. **IndexedDB Serialized Write Queue (`idbStorage.ts`)**:
   Promise-chained queue execution guarantees that overlapping asynchronous writes never collide, preventing transaction aborts and race-condition data corruption.
2. **Integer-Cent Fixed-Precision Currency Engine (`utils/money.ts`)**:
   All monetary calculations (sales, net profit, credit lines, partial payments) are converted to integer cents (`Math.round(amount * 100)`), eliminating IEEE-754 binary floating-point drift (e.g. `0.1 + 0.2 !== 0.3`).
3. **Constant-Time Bitwise XOR PIN Comparison (`utils/pinCrypto.ts`)**:
   Credential verification iterates through every character of equal-length SHA-256 digests using bitwise XOR (`diff |= a.charCodeAt(i) ^ b.charCodeAt(i)`), neutralising timing side-channel attacks.
4. **Idempotent ON CONFLICT Outbox Batch Ingestion (`backend-api/src/db/syncRepository.ts`)**:
   Server-side event claiming in `processed_outbox_events` atomically prevents retried offline batches or network replay storms from double-applying ledger mutations.
5. **Exact Julian Day Number Ethiopian Calendar Math (`utils/ethiopianDate.ts`)**:
   Converts Gregorian timestamps to the Ethiopian Calendar (ዓ.ም / ዓመተ ምሕረት) via astronomical intercalary Julian Day Number mathematics, avoiding approximate month-offset drift.

---

## 3. Core Functionality & Edge-Case Reliability

### True IndexedDB Persistence on Page Reload (F5)
- Active session state (`active_session_role`) is safely preserved in IndexedDB metadata. Reloading the browser (F5) never overwrites existing records or wipes unpushed outbox mutations.
- State mutation functions (`setAndSave`) are guarded against execution prior to store hydration (`isLoaded === true`), preventing accidental initialisation overwrites.

### Credit Math: `recordCreditPay` vs. `editDebt`
- **Partial Payments (`recordCreditPay`)**: Subtracted cleanly using integer-cent subtraction (`subMoney`). Zero-balance customers remain preserved in the customer database for future credit cycles.
- **Direct Balance Edits (`editDebt`)**: Replace the remaining balance using integer-cent math and append a signed `Balance Adjustment` entry to the customer ledger. These overrides remain distinct from recorded payments.

### Telegram bot commands
- Profile and Reports link to the bot; reports are requested from the bot chat rather than sent redundantly from the Reports screen.
- `/start <referralCode>` links an existing shop to its Telegram chat; if the shop has not synced yet, its link is held until sync completes. `/help`, `/menu`, `/daily`, `/weekly`, `/monthly`, `/alltime`, `/custom YYYY-MM-DD YYYY-MM-DD`, `/credit`, `/stock`, `/expenses`, and `/lang` are supported in Amharic, Afaan Oromoo, Tigrinya, and English.
- `/menu` and `/help` show inline buttons for all 12 bot commands. Language preferences are stored in both `telegram_chat_settings` and `shops.language`.

### Ledger photo scanning
- The app captures a notebook/receipt photo and posts it to `/api/ai/scan-ledger`. Configure `AI_SCAN_API_URL` on the Worker to enable extraction; the service expects `{ "rows": [{ "name": "...", "qty": 1, "buyingCost": 1, "sellingPrice": 1 }] }`.
- When the extraction service is not configured or available, the app opens an editable row for manual entry. Uploaded images are forwarded only to the explicitly configured endpoint.

---

## 4. World-Class UI/UX & Cross-Platform PWA

### Responsive Design (360px to 1440px)
- Pixel-perfect typography and touch ergonomics across AuthGate and all 5 tabs: **Sell**, **Credit / Dubie**, **Stock**, **Reports**, and **Profile**.
- Safe-area inset handling for modern mobile viewports (iOS Safari navigation bars and Android gestures).

### Cross-Platform PWA Installation (`InstallAppModal.tsx`)
- **Android / Chrome / Edge**: Captures native `beforeinstallprompt`; the prominent "Install App" button opens the native install prompt when available.
- **iOS Safari**: Automatically detects iOS devices and shows an intuitive 2-step visual guide after the install button is tapped:
  1. *Tap the Share icon in the Safari toolbar*
  2. *Select "Add to Home Screen"*
- **Service Worker (`public/sw.js`)**: Pre-caches application shell, icons, and webmanifest for instant offline launch.

### Privacy & Clean Onboarding
- The root screen supports account sign-in and shop registration with email or Ethiopian phone plus password.
- Owner PIN recovery verifies the shop account password server-side; cashier PIN resets are owner-managed.
- Demo data and shop PIN records are isolated from real shops. Demo PINs are `1234` (Owner) and `0000` (Staff); PIN changes are disabled in Demo Mode.
- `/lock` is available only after a shop profile has been saved on the device.

### Four-language interface
The interface supports **Amharic (አማርኛ)**, **Afaan Oromoo**, **Tigrinya (ትግርኛ)**, and **English**.

---

## 5. Runtime configuration

Set the Worker secrets and apply all database migrations before enabling account auth, Telegram linking, or reports:

```powershell
Set-Location backend-api
npx wrangler secret put DATABASE_URL
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
npx wrangler secret put AI_SCAN_API_URL
npx wrangler secret put AI_SCAN_API_KEY
```

Set `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` in the web build to override the default bot username. Set `NEXT_PUBLIC_API_URL` to the Worker origin; the Next.js backend proxy uses it for authentication and sync. Apply `backend-api/migrations/0005_shop_auth.sql` to add account credentials, sessions, and login throttling. Account passwords are stored as salted PBKDF2 hashes; browser sessions use HttpOnly cookies. The AI scan endpoint and API key are optional; without them, users can complete the import manually.

## 6. Directory Structure

```
suq-smart/
├── netlify.toml                               # Netlify headers & routing configuration
├── README.md                                  # Production architecture guide
├── backend-api/                               # Cloudflare Workers + Hono Backend
│   ├── migrations/
│   │   ├── 0001_init.sql
│   │   ├── 0002_telegram_bot.sql
│   │   ├── 0003_telegram_pending_links.sql
│   │   └── 0004_shop_language.sql
│   ├── src/
│   │   ├── controllers/                       # Health, sync, Telegram, and AI scan handlers
│   │   ├── db/                                # Neon client & sync repository
│   │   ├── middleware/                        # Security headers, CORS & error handlers
│   │   ├── routes/                            # Hono routers
│   │   ├── schemas/                           # Zod validation schemas
│   │   ├── services/                          # Sync, Telegram bot, and AI scan services
│   │   ├── types/                             # Environment bindings
│   │   └── index.ts                           # Serverless entrypoint
│   ├── wrangler.toml                          # Worker configuration
│   └── package.json
└── nextjs-app/                                # Offline-First Next.js PWA
    ├── public/
    │   ├── manifest.webmanifest               # PWA Web App Manifest
    │   └── sw.js                              # Service worker asset cache
    ├── src/
    │   ├── app/
    │   │   ├── api/ai/scan-ledger/            # Next.js AI scan proxy
    │   │   ├── layout.tsx                     # PWA metadata & manifest links
    │   │   ├── page.tsx                       # Master hydrated POS state coordinator
    │   │   └── globals.css
    │   ├── components/pos/                    # Touch-optimised POS components
    │   │   ├── AuthGate.tsx                   # Lock screen & registration gateway
    │   │   ├── InstallAppModal.tsx            # Android & iOS Safari PWA install guide
    │   │   ├── SellWorkspace.tsx              # Cart & keypad transaction workflow
    │   │   ├── CreditLedgerTab.tsx            # Dubie & Bidr credit accounts
    │   │   ├── StockManagerTab.tsx            # Inventory & price manager
    │   │   ├── ReportsExpensesTab.tsx         # Financial summaries and PDF export
    │   │   └── ProfileSubscriptionTab.tsx     # Tier manager & Telegram bot configuration
    │   ├── db/
    │   │   ├── idbStorage.ts                  # Serialized IndexedDB transaction queue
    │   │   └── syncEngine.ts                  # Outbox event manager & network flusher
    │   ├── i18n/                              # 4-Language dictionary (am, om, ti, en)
    │   ├── types/pos.ts                       # Strict domain TypeScript interfaces
    │   └── utils/                             # Fixed-precision math, Web Crypto & calendar
    └── package.json
```

---

## 7. Verification & Build Gate

```powershell
# Verify Frontend
Set-Location nextjs-app
npm run typecheck
npm run lint
npm run build

# Verify Backend
Set-Location ..\backend-api
npm run typecheck
npm run lint
npm run build
```

---

## 8. License

Proprietary — Developed for Ethiopian Retail Digitalization. All rights reserved.

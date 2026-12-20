# SuqSmart (ሱቅ ስማርት) — Offline-First Retail POS & Credit / Loan Ledger

[![Next.js](https://shields.io)](https://nextjs.org)
[![Cloudflare Workers](https://shields.io)](https://cloudflare.com)
[![Neon PostgreSQL](https://shields.io)](https://neon.tech)
[![TypeScript](https://shields.io)](https://typescriptlang.org)

> **Offline-first Point of Sale (POS) and Credit / Loan ledger engineered for Ethiopian retail merchants.** Built to operate reliably across intermittent connectivity in **Amharic (አማርኛ), Afaan Oromoo, Tigrinya (ትግርኛ), and English**.

---

## Quick Navigation

- [1. Live Deployment & Demo Mode](#1-live-deployment--demo-mode)
- [2. System Architecture](#2-system-architecture)
- [3. Core Implemented Capabilities](#3-core-implemented-capabilities)
- [4. Current Limitations & Planned Roadmap](#4-current-limitations--planned-roadmap)
- [5. Tech Stack](#5-tech-stack)
- [6. Local Development Setup](#6-local-development-setup)
- [7. Production Deployment](#7-production-deployment)
- [8. License](#8-license)

---

## 1. Live Deployment & Demo Mode

- **Live Web App (PWA):** https://suq-smart.netlify.app
- **Telegram Bot:** `@suqsmart_addis_bot`
- **1-Click Demo Mode:** Open https://suq-smart.netlify.app and click **Try Live Demo** to test pre-seeded Ethiopian retail inventory, sales, and customer credit/loan workflows locally in your browser without creating an account or modifying cloud records.

---

## 2. System Architecture

SuqSmart pairs an IndexedDB-backed Next.js Progressive Web App (`nextjs-app`) with a Cloudflare Workers + Hono REST API (`backend-api`) and Neon Serverless PostgreSQL.

```mermaid
flowchart TD
    subgraph Client["Merchant Device (Next.js PWA)"]
        UI["POS Workspace (Sell / Credit & Loan / Stock / Reports / Profile)"]
        Auth["Local Cryptographic PIN Lock & RBAC"]
        IDB[("Browser IndexedDB")]
        Outbox["Transactional Outbox Queue"]
        UI --> Auth
        Auth --> IDB
        UI --> IDB
        IDB --> Outbox
    end

    subgraph Proxy["Same-Origin Server Proxy"]
        BackendProxy["HttpOnly Session Cookie + Device ID Proxy"]
    end

    subgraph Worker["Cloudflare Workers (Hono + Zod)"]
        AuthAPI["Authentication, Sessions & Telegram OTP"]
        SyncAPI["Idempotent Cloud Sync (Push & Pull)"]
        BotAPI["Telegram Bot Webhook (12 Commands)"]
        CronJob["Nightly Summary Scheduler (8:00 PM EAT)"]
        ScanAPI["AI Ledger Image Extraction"]
    end

    subgraph Neon["Neon Serverless PostgreSQL"]
        DB[("Multi-Tenant Relational Database & Idempotency Log")]
    end

    Outbox --> BackendProxy
    BackendProxy --> AuthAPI
    BackendProxy --> SyncAPI
    AuthAPI --> DB
    SyncAPI --> DB
    BotAPI --> DB
    CronJob --> DB
```




## 3. Core Implemented Capabilities


#### 1-Click Browser-Isolated Demo Mode

• Launches immediately via Try Live Demo with zero registration required.
• Populates realistic Ethiopian retail products, sales, expenses, and customer credit/loan balances strictly inside local browser IndexedDB, isolated from cloud synchronization.

#### Registration, Telegram OTP & Device Verification

**• Shop Registration:** Collects shop details, Ethiopian phone number (09... / 07... / +251...), account password, and separate Owner and Helper PINs, requiring 6-digit Telegram OTP verification before sign-in.

**• Unrecognized Device Challenge:** Signing in from a new browser or device triggers a Telegram OTP check before issuing an HttpOnly; SameSite=Strict session cookie and hydrating cloud state into IndexedDB.

**• Rate Limiting:** Sign-ins, OTP requests, OTP verification, password changes, and PIN resets enforce persistent database-backed throttling and temporary lockout.

### Owner Security & Role-Based Access Control (RBAC)

**• Cryptographic Hashing:** Passwords and 4-digit PINs are hashed with Web Crypto PBKDF2-SHA256 (100,000 iterations), random per-record salts, and constant-time comparison.

**• Credential Management:** Owners can change their account password (revoking other active sessions), reset the Helper PIN, and recover a forgotten Owner PIN or password via Telegram OTP or current credentials.

**• Helper Isolation:** Helper sessions restrict access to wholesale buying costs, net profit figures, PDF financial reports, voiding sales, direct balance overrides, and security settings on both the client UI and server sync endpoints.

#### Dual-Ledger Credit (ዱቤ) & Loan (ብድር) Management

• Tracks itemized goods credit (ዱቤ) separately from standalone cash or digital loans (ብድር) per customer.
• Maintains timestamped, role-attributed history for every credit entry, partial payment, and adjustment, with one-tap Telegram/SMS reminders and printable PDF statements.

### Telegram Bot & Automated Nightly Reports

• Links registered shops via /start (contact sharing or one-time link code) with webhook secret verification.

• Supports 12 native bot commands across Amharic, Afaan Oromoo, Tigrinya, and English: /start, /daily, /weekly, /monthly, /alltime, /custom YYYY-MM-DD YYYY-MM-DD, /credit, /stock, /expenses, /lang, /menu, and /help.

• Runs a daily scheduled job at 8:00 PM EAT (0 17 * * * UTC) to deliver automated sales, expense, credit collection, and net profit summaries to linked shop owners.

### Offline Sync, Exact Currency Math & Notebook Scanner

• Idempotent Cloud Sync: Commits outbox batches inside PostgreSQL transactions with event-ID deduplication so retries never duplicate sales or double-deduct inventory.

• Exact Birr (ETB) Arithmetic: Uses integer-cent calculations in the client and NUMERIC(12, 2) in PostgreSQL to prevent floating-point rounding drift.

• Digital Payment Reference Check: Supports 30 Ethiopian banks and mobile wallets with SMS/Transaction ID validation and explicit Owner/Helper manual confirmation.

• Notebook / Invoice Scanner: Supports camera capture, photo upload via Gemini Vision, and an offline manual/pasted line parser with a review step before importing items into stock.



---

## 4. Current Limitations & Planned Roadmap

To keep documentation aligned with actual implementation, the following items are not yet complete and are planned for upcoming releases:

1. **Direct Telebirr / Bank Merchant Webhook Verification (In Progress):**
   - Digital payments currently rely on selecting the bank/wallet provider, validating the pasted payment SMS or transaction reference format, and explicit Owner/Helper confirmation.
   - **Planned:** Server-to-server webhook integration with Telebirr and CBE Merchant APIs to verify transaction references and amounts automatically against provider records.
2. **Handwritten Amharic Notebook Preprocessing:**
   - Printed receipts and structured line input extract reliably, while noisy handwritten Amharic notebooks still require careful review in the confirmation modal before import.
   - **Planned:** Client-side contrast normalization, deskewing, and specialized Ethiopic receipt fine-tuning.

3. **Automated Test Suite & CI Pipeline:**
   - Automated unit, integration, and end-to-end tests are not yet included in the repository.
   - **Planned:** Adding unit tests for currency math, cryptographic hashing, and SMS parsing, plus end-to-end offline sync tests and GitHub Actions CI checks.
4. **Multi-Branch Inventory & Supplier Ledgers:**
   - The current release models single-shop inventory and customer credit/loan ledgers.
   - **Planned:** Multi-branch stock transfers and supplier payable tracking.

---

## 5. Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend PWA** | Next.js 16 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, IndexedDB, Web Crypto API |
| **Edge Backend** | Cloudflare Workers, Hono, TypeScript, Zod, Wrangler Cron Triggers |
| **Database** | Neon Serverless PostgreSQL |
| **Integrations** | Telegram Bot API (Webhooks, Menu Commands, OTP Delivery), Google Gemini Vision API |
| **Hosting** | Netlify (Frontend & Same-Origin Proxy) & Cloudflare Workers (Edge API) |

---

## 6. Local Development Setup

### Prerequisites
- Node.js 20+
- A [Neon](https://neon.tech) PostgreSQL database with the SQL migrations in `backend-api/migrations` applied in order
- A Telegram Bot token from `@BotFather`

### 1. Backend Edge API (`backend-api`)
```bash
cd backend-api
npm install
cp .dev.vars.example .dev.vars   # Configure DATABASE_URL, CORS_ORIGIN, TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME
npm run typecheck
npm run dev                      # Starts local worker on http://localhost:8787
```

### 2. Frontend PWA (nextjs-app)
```bash
cd nextjs-app
npm install
cp .env.example .env.local       # Configure NEXT_PUBLIC_API_URL and NEXT_PUBLIC_TELEGRAM_BOT_USERNAME
npm run typecheck
npm run build
npm run dev                      # Starts local app on http://localhost:3000

```

 ## 7. Production Deployment

#### Backend Edge API (Cloudflare Workers)
```bash
cd backend-api
npx wrangler secret put DATABASE_URL
npx wrangler secret put CORS_ORIGIN
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_BOT_USERNAME
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
npx wrangler secret put AI_SCAN_API_KEY
npm run deploy
```


## 8. License

Proprietary — Developed for Ethiopian Retail Digitalization. All rights reserved.


# SuqSmart (ሱቅ ስማርት) — Offline-First Retail POS & Credit Ledger

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=flat&logo=next.js)](https://nextjs.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Hono-F38020?style=flat&logo=cloudflare)](https://workers.cloudflare.com/)
[![Neon PostgreSQL](https://img.shields.io/badge/Neon-Serverless_Postgres-00E599?style=flat&logo=postgresql)](https://neon.tech/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x_Strict-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Netlify Ready](https://img.shields.io/badge/Deploy-Netlify-00C7B7?style=flat&logo=netlify)](https://www.netlify.com/)

> **Production-grade, offline-first Point of Sale (POS) and Dubie/Bidr credit ledger engineered specifically for Ethiopian small-and-medium retail merchants.** Built to withstand intermittent 2G/3G connectivity, frequent power fluctuations, and bilingual retail operations in **Amharic (አማርኛ), Afaan Oromoo, Tigrinya (ትግርኛ), and English**.

---

## 1. Full-Stack Edge Architecture

SuqSmart couples a zero-`localStorage` PWA client deployed on **Netlify** with an ultra-low latency serverless edge API running on **Cloudflare Workers** powered by **Hono** and **Neon Serverless PostgreSQL**.

```mermaid
flowchart TD
    subgraph Client["Merchant Device (Offline-First PWA on Netlify)"]
        UI["5 Touch-First Tabs (Sell / Dubie / Stock / Reports / Profile)"]
        Crypto["Cryptographic RBAC (Web Crypto SHA-256 + Salt/Pepper)"]
        IDB[("IndexedDB Queue & Storage (idbStorage.ts)")]
        Outbox["Outbox Event Queue (syncEngine.ts)"]
        
        UI --> Crypto
        Crypto --> IDB
        UI --> IDB
        IDB --> Outbox
    end

    subgraph Network["Network Layer (Auto-Reconnection)"]
        OnlineCheck{"Online & API Configured?"}
        Outbox --> OnlineCheck
    end

    subgraph Cloudflare["Edge Gateway (Cloudflare Workers)"]
        Hono["Hono Framework API Router"]
        SecurityMW["Security Headers + Dynamic Origin CORS"]
        ZodVal["Zod Strict Schema Validation"]
        SyncCtrl["POST /api/sync/push Controller"]
        
        OnlineCheck -- "Batched Push (Bearer / Device ID)" --> SecurityMW
        SecurityMW --> Hono
        Hono --> ZodVal
        ZodVal --> SyncCtrl
    end

    subgraph Neon["Data Layer (Neon Serverless PostgreSQL)"]
        Tx["ACID Database Transaction"]
        EventDedupe[("processed_outbox_events (ON CONFLICT DO NOTHING)")]
        RelationalTables[("shops, products, sales, customers, debt_entries, expenses")]
        
        SyncCtrl --> Tx
        Tx --> EventDedupe
        EventDedupe -- "If Event Not Processed" --> RelationalTables
    end
```

---

## 2. Idempotency & ACID Transaction Design

Offline transactions and network failures frequently trigger retry storms. SuqSmart guarantees strict **Exactly-Once Semantics (EOS)** using a transactional outbox and server-side deduplication log.

### Guaranteed Idempotency Flow
1. **Client Event Enqueueing**: Every local mutation (e.g. sale, debt assignment, payment, inventory change) is atomically persisted in IndexedDB and given a cryptographically random UUID v4 event ID in `outbox_events`.
2. **Batch Flushes**: When network connectivity is established, `syncEngine.ts` streams events in FIFO order to `POST /api/sync/push`.
3. **Atomic Processing (`processed_outbox_events`)**:
   ```sql
   INSERT INTO processed_outbox_events (id, device_id, table_name, processed_at)
   VALUES ($1, $2, $3, NOW())
   ON CONFLICT (id) DO NOTHING
   RETURNING id;
   ```
4. **Conditional Execution**: If `RETURNING id` is empty, the database transaction recognizes that the event was previously applied and safely skips re-executing business logic (preventing duplicate sales, double-counting customer debt, or double-deducting stock).
5. **ACID Commit**: All events within a push batch are executed within a single database transaction (`BEGIN ... COMMIT`). If any unhandled exception occurs, the entire batch rolls back, and the client retains the queue for exponential-backoff retry.
6. **Outbox Pruning**: Once the server acknowledges successful ingestion (`synced: true`), the client marks events as synced and periodically purges events older than 7 days.

---

## 3. Cryptographic RBAC & Security Model

SuqSmart protects merchant business intelligence, cost prices, and customer ledgers against unauthorized terminal access using modern Web Cryptography standards.

### Architecture Highlights
- **Zero LocalStorage**: To mitigate cross-site scripting (XSS) state theft, all application state, encryption salts, and tokens are kept in private asynchronous IndexedDB instances with strict object store separation.
- **Salted Web Crypto SHA-256 + System Pepper**:
  - Raw PINs are never stored in plaintext or reversible formats.
  - Hashing utilizes `crypto.subtle.digest('SHA-256', ...)` combining:
    $$\text{Hash} = \text{SHA-256}(\text{Salt} \mathbin{\Vert} \text{Raw PIN} \mathbin{\Vert} \text{System Pepper})$$
  - Each shop generates a cryptographically secure 16-byte random hexadecimal salt upon setup.
- **Constant-Time Comparison**:
  - Buffer verification uses bitwise XOR operations (`acc |= a.charCodeAt(i) ^ b.charCodeAt(i)`) across equal-length digests to neutralize side-channel timing attacks.
- **Brute-Force Lockout Defense**:
  - 3 consecutive failed unlock attempts triggers a hard 3-minute lockout (`lockedUntil = Date.now() + 180_000`). Lockout state persists across browser tab refreshes inside IndexedDB.
- **Role Isolation (Owner vs. Helper)**:
  - **Owner**: Full access to profit analysis, supplier cost margins, debt forgiveness, manual balance edits, and shop profile settings.
  - **Helper (Cashier)**: Restricted access — cost prices and profit margins are obfuscated across reports and stock management, sale voids are blocked, and customer deletion is disabled.

---

## 4. Integer-Cent Currency Engine (Zero Float Errors)

Ethiopian Birr transactions in retail environments demand zero floating-point drift (e.g. `0.1 + 0.2 = 0.30000000000000004`). 

SuqSmart enforces integer arithmetic through `utils/money.ts`:
- **Cents Representation**: All arithmetic operations convert ETB to integer cents (`Math.round(etb * 100)`).
- **Pure Helpers**: Safe addition (`addMoney`), subtraction (`subMoney`), multiplication (`mulMoney`), and sum reduction (`sumMoney`) guarantee exact two-decimal precision.
- **PostgreSQL Schema**: Every monetary field is mapped to `NUMERIC(12, 2)` with strict non-negative constraints.

---

## 5. Case Study: Merkato Field Validation

In Addis Ababa's **Merkato** (Africa's largest open-air marketplace), retail merchants face three critical operational hurdles:
1. **Unstable 2G/3G Cellular Coverage**: Network dropouts occur mid-transaction.
2. **Traditional Credit Culture ("Dubie" vs "Bidr")**:
   - **Dubie (ዱቤ)**: Short-term credit for consumer goods (e.g., pasta, cooking oil, soap).
   - **Bidr (ብድር)**: Direct cash loans borrowed by trusted neighbors or fellow stalls (e.g. taxi fare, emergency cash).
3. **Multilingual Workforce**: Cashiers and shop owners regularly switch between Amharic, Afaan Oromoo, Tigrinya, and English.

### How SuqSmart Solves This
- **Instant 1-Click Offline Setup**: Shop owners can launch a complete demonstration store ("Try Live Demo Shop") that seeds realistic Ethiopian retail products, customers with historical Dubie and Bidr ledgers, and transactions atomically into IndexedDB.
- **Split Ledger Accounting**: Debt statements clearly distinguish between goods credit (ዱቤ) and direct cash loans (ብድር) with automated SMS and WhatsApp-ready payment reminder scripts in all 4 languages.
- **Digital Payment Verification**: Integrated Telebirr and CBE Birr transaction ID capture with auto-parsing and SMS confirmation reconciliation.

---

## 6. Directory Structure

```
suq-smart/
├── netlify.toml               # Netlify SPA redirect & header rules
├── README.md                  # System architecture & deployment guide
├── backend-api/               # Cloudflare Workers + Hono Backend
│   ├── migrations/
│   │   └── 0001_init.sql      # 10-table PostgreSQL relational schema
│   ├── src/
│   │   ├── controllers/       # HTTP request handlers (health, sync)
│   │   ├── db/                # Neon serverless client & transactional repository
│   │   ├── middleware/        # Dynamic CORS & centralized error handler
│   │   ├── routes/            # Route declarations (/api/health, /api/sync)
│   │   ├── schemas/           # Strict Zod event ingestion schemas
│   │   ├── services/          # Business logic & batch sync coordinator
│   │   └── index.ts           # Hono edge entrypoint
│   ├── wrangler.toml          # Cloudflare Worker configuration
│   └── package.json
└── nextjs-app/                # Offline-First Next.js PWA
    ├── src/
    │   ├── app/               # App Router pages, layout, PWA manifest, and icon
    │   ├── components/pos/    # 5 Modular POS Tabs & Authentication Gateways
    │   ├── db/                # Async IndexedDB wrapper & Outbox Sync Engine
    │   ├── i18n/              # 4-Language localization dictionary (am, om, ti, en)
    │   ├── services/          # SMS confirmation parser (Telebirr, CBE)
    │   ├── types/             # Strict TypeScript domain interfaces
    │   └── utils/             # Money math, Web Crypto RBAC, Ethiopian calendar, PDF export
    └── package.json
```

---

## 7. Environment Variables & Setup Guide

### Prerequisites
- Node.js 20+ / npm 10+
- A [Neon Serverless PostgreSQL](https://neon.tech) database instance
- (Optional) Cloudflare account for production Workers deployment

---

### Backend Setup (`backend-api`)

1. Navigate to the backend directory:
   ```bash
   cd backend-api
   npm install
   ```

2. Configure environment variables:
   Copy `.dev.vars.example` to `.dev.vars`:
   ```bash
   cp .dev.vars.example .dev.vars
   ```

   Configure the variables inside `.dev.vars`:
   ```ini
   # PostgreSQL pooled connection string from Neon Console
   DATABASE_URL="postgres://user:password@ep-sample-123456.us-east-2.aws.neon.tech/neondb?sslmode=require"

   # Allowed frontend origins for CORS (comma-separated for multiple origins)
   CORS_ORIGIN="http://localhost:3000,https://suqsmart.netlify.app"
   ```

3. Run migrations against your Neon database:
   Execute `migrations/0001_init.sql` using psql or the Neon SQL Editor:
   ```bash
   psql "$DATABASE_URL" -f migrations/0001_init.sql
   ```

4. Verify backend type-checking:
   ```bash
   npm run typecheck
   ```

5. Run backend locally using Wrangler:
   ```bash
   npm run dev
   ```

6. Deploy to Cloudflare Workers:
   ```bash
   npm run deploy
   ```

---

### Frontend Setup (`nextjs-app`)

1. Navigate to the frontend directory:
   ```bash
   cd nextjs-app
   npm install
   ```

2. Configure environment variables:
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

   ```ini
   # URL of your Cloudflare Worker backend
   NEXT_PUBLIC_API_URL="http://localhost:8787"
   ```

3. Verify frontend type-checking & linting:
   ```bash
   npm run typecheck
   npm run lint
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. Test production build:
   ```bash
   npm run build
   ```

---

## 8. Deployment Guide

### Deploying Frontend to Netlify
1. Connect your repository to Netlify.
2. Set **Base directory** to `nextjs-app`.
3. Set **Build command** to `npm run build`.
4. Set **Publish directory** to `.next`.
5. Add environment variable `NEXT_PUBLIC_API_URL` pointing to your deployed Cloudflare Worker (e.g. `https://api.suqsmart.workers.dev`).
6. The included `netlify.toml` automatically configures necessary client-side routing rewrites and security headers.

### Deploying Backend to Cloudflare Workers
1. Authenticate with Wrangler:
   ```bash
   npx wrangler login
   ```
2. Store your Neon `DATABASE_URL` secret securely in Cloudflare:
   ```bash
   npx wrangler secret put DATABASE_URL
   ```
3. Set `CORS_ORIGIN` in `wrangler.toml` or as a secret:
   ```bash
   npx wrangler secret put CORS_ORIGIN
   ```
4. Deploy the worker:
   ```bash
   npm run deploy
   ```

---

## 9. Quality Verification Summary

| Target | Command | Status | Result |
|---|---|---|---|
| Frontend TypeScript | `npm run typecheck` in `nextjs-app` | ✅ Pass | 0 errors (`strict: true`) |
| Frontend Linter | `npm run lint` in `nextjs-app` | ✅ Pass | 0 warnings, 0 errors |
| Frontend Build | `npm run build` in `nextjs-app` | ✅ Pass | Optimized static production bundle |
| Backend TypeScript | `npm run typecheck` in `backend-api` | ✅ Pass | 0 errors (`strict: true`) |
| Database Migration | `0001_init.sql` | ✅ Verified | 10 Relational tables + Outbox log |

---

## 10. License

Proprietary — Developed for Ethiopian Retail Digitalization. All rights reserved.

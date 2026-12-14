# SkillSwap — Supabase & Cloudflare Workers Deployment Guide

This guide covers configuring the **Supabase PostgreSQL** backend and deploying the **React + TypeScript + Vite** frontend to **Cloudflare Workers** using **Workers Static Assets** (`@cloudflare/vite-plugin` and `wrangler.jsonc`).

---

## 1. Prerequisites

- Node.js 20+ and npm
- A Supabase account and project (Free tier supported)
- Supabase CLI (`npx supabase`)
- A Cloudflare account (Workers Free plan supported) and GitHub repository connected to Cloudflare Workers Builds (or Wrangler CLI via `npx wrangler login`)
- Optional for local DB tests without Docker: PostgreSQL 16 binaries (`initdb`, `pg_ctl`, `createdb`, `psql`)

---

## 2. Configure Your Remote Supabase Project

> **Note:** Make sure these remote Supabase steps are completed and verified against your target project before expecting the deployed frontend to work.

1. **Create a Supabase project** in the [Supabase Dashboard](https://supabase.com/dashboard).
2. **Enable Anonymous Sign-Ins**:
   - Navigate to **Authentication → Providers → User Signups** (or **Anonymous Sign-Ins**) in the Supabase Dashboard.
   - Toggle **Allow anonymous sign-ins** **ON** and save.
   - *(For local Supabase CLI stacks, `supabase/config.toml` already sets `enable_anonymous_sign_ins = true`.)*
3. **Link the Supabase CLI** to your remote project:
   ```bash
   npx supabase login
   npx supabase link --project-ref <YOUR_PROJECT_REF>
   ```
4. **Push all database migrations** to the linked project:
   ```bash
   npx supabase db push
   ```
   The migrations in `supabase/migrations/` set up:
   - `001_initial_schema.sql` — Core tables (`workspaces`, `demo_members`, `offers`, `time_slots`, `bookings`, `wallet_accounts`, `wallet_transactions`, `ratings`, `offer_seed_ratings`) and views (`offer_rating_stats`, `wallet_reconciliation`).
   - `002_rls_policies.sql` — Row-Level Security (`*_select_own` policies) isolating every table by `workspaces.owner_user_id = auth.uid()`.
   - `003_constraints_indexes.sql` — Check constraints, foreign keys, and indexes.
   - `004_database_functions.sql` — Immutability/validation triggers and PostgreSQL RPC functions (`set_active_member`, `create_offer`, `add_offer_slot`, `book_session`, `cancel_session`, `complete_session`, `submit_rating`, `reconcile_workspace_wallets`).
   - `005_demo_seed.sql` — Per-workspace demo seeding (`_seed_workspace_data`, `bootstrap_demo_workspace`, `reset_demo_workspace`).
   - `006_security_hardening.sql` — Revokes direct `INSERT`/`UPDATE`/`DELETE`/`TRUNCATE` from `PUBLIC`, `anon`, and `authenticated`, and grants `EXECUTE` on validated public RPCs only to `authenticated`.
5. *(Optional)* **Regenerate TypeScript types from your linked database**:
   ```bash
   npx supabase gen types typescript --linked > src/types/database.types.ts
   ```

---

## 3. Environment Variables (Local & Cloudflare Builds)

1. Copy `.env.example` to `.env.local` for local development:
   ```bash
   cp .env.example .env.local
   ```
2. Set your Supabase project URL and **Publishable (anon) Key** from **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>
   ```
3. **Security rules**:
   - **Never** commit `.env.local` to Git (ignored by `.gitignore`).
   - **Never** put `service_role` keys, secret keys, or database passwords into `.env.local` or any `VITE_*` variable — all `VITE_*` values are compiled into public browser JavaScript.
4. **Cloudflare Workers Builds behavior**:
   - Because Vite injects `import.meta.env.VITE_*` statically at compile time, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` must be configured as **Build variables** (build-time variables) in Cloudflare Workers Builds rather than only runtime Worker secrets.

---

## 4. Local Development & Testing

- **Install dependencies and start the Vite dev server (with `@cloudflare/vite-plugin`)**:
  ```bash
  npm install
  npm run dev
  ```
  On first browser load, `src/hooks/useAuth.ts` checks `supabase.auth.getSession()` and calls `supabase.auth.signInAnonymously()` automatically (no login form). `AppContext` then invokes `bootstrap_demo_workspace()` to load your isolated workspace from PostgreSQL.

- **Local full Supabase stack (requires Docker + Supabase CLI)**:
  ```bash
  npx supabase start
  npx supabase db reset
  ```

- **Run frontend Vitest suite** (`jsdom` test mode):
  ```bash
  npm test
  ```

- **Run PostgreSQL 16 integration, RLS, financial, and concurrency tests**:
  ```bash
  npm run test:db
  ```
  *(Requires local PostgreSQL 16 tools `initdb`, `pg_ctl`, `createdb`, and `psql`.)*

- **Verify TypeScript compilation and production build**:
  ```bash
  npm run build
  ```
  This runs `tsc -b && vite build`, producing static assets in `dist/`, generated `dist/wrangler.json`, `dist/.assetsignore`, and `.wrangler/deploy/config.json`.

- **Preview locally inside Cloudflare's `workerd` runtime**:
  ```bash
  npm run preview
  ```
  Verify that nested React Router routes (`/marketplace`, `/sessions`, `/wallet`, `/mentor`, `/settings`) render cleanly on direct navigation and browser refresh.

---

## 5. Production Deployment to Cloudflare Workers

SkillSwap uses `vite.config.ts` (`@cloudflare/vite-plugin` alongside `@vitejs/plugin-react` and `@tailwindcss/vite`) and `wrangler.jsonc`:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "skillswap",
  "compatibility_date": "2026-12-01",
  "assets": {
    "not_found_handling": "single-page-application"
  }
}
```

- There is **no** Cloudflare Worker API backend (`main` is omitted); Supabase handles all database queries, RLS, auth, and RPC logic.
- `"not_found_handling": "single-page-application"` ensures Cloudflare Workers Static Assets serves `index.html` for all React Router paths on refresh.

### Option A: Cloudflare Dashboard (Workers Builds via GitHub)

1. Push your repository to GitHub and verify `.env.local`, `.wrangler/`, and `dist/` are not tracked (`git status`).
2. In the [Cloudflare Dashboard](https://dash.cloudflare.com), go to **Workers & Pages → Create application → Import a repository** (GitHub) and select your repository.
3. Configure the build settings (**Settings → Build**):
   - **Worker name:** `skillswap`
   - **Production branch:** `main`
   - **Root directory:** `/` (default)
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
4. Under **Build variables and secrets**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Save and trigger a deployment, then verify in the live URL:
   - App opens directly without a login screen.
   - Refreshing `/marketplace`, `/sessions`, `/wallet`, `/mentor`, or `/settings` returns the app without a 404.
   - Bookings and wallet updates persist across page reloads, while an incognito window receives a separate isolated workspace.

### Option B: Manual CLI Deployment

```bash
npx wrangler login
npm run deploy
```

`npm run deploy` runs `npm run build` (`tsc -b && vite build`) followed by `wrangler deploy`, which automatically uses `.wrangler/deploy/config.json` → `dist/wrangler.json`.

---

## 6. Known Limitations & Free-Tier Considerations

- **Anonymous workspace accumulation:** Each distinct browser profile or incognito session creates a new anonymous Supabase user and seeded demo workspace. Clearing browser storage (`skillswap_supabase_auth`) starts a fresh workspace, and old anonymous records remain in PostgreSQL unless periodically cleaned up.
- **No cross-device account login:** Because authentication is anonymous-only (`[auth.email] enabled = false` in `supabase/config.toml`), workspaces are tied to the browser session and do not sync across devices.
- **Build-time environment variables:** Changing `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` in Cloudflare requires triggering a new build and deploy.
- **Supabase Free Tier limits:** Inactive free-tier projects pause automatically after 7 days; free-tier quotas apply to database storage (500 MB), monthly egress, and anonymous sign-in rate limits.
- **Cloudflare Workers Free Plan limits:** Subject to daily Worker request quotas and monthly Workers Builds minutes/concurrency limits.
- **Legacy `vercel.json`:** `vercel.json` remains in the repository as an unused legacy file and is ignored by Cloudflare Workers.

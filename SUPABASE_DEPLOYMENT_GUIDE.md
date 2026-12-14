# SkillSwap — Supabase & Vercel Setup and Deployment Guide

## 1. Prerequisites

- Node.js 20+ and npm
- A Supabase account and project (free tier supported)
- Supabase CLI (`npm install -g supabase` or `npx supabase`)
- Vercel account for frontend hosting
- Optional for local DB tests without Docker: PostgreSQL 16 (`psql`, `initdb`, `pg_ctl`)

---

## 2. Connect & Configure Your Remote Supabase Project

1. **Create a Supabase project** in the Supabase Dashboard.
2. **Enable Anonymous Sign-Ins**:
   - Navigate to **Authentication → Providers → User Signups** (or **Anonymous Sign-Ins**) in the Supabase Dashboard.
   - Toggle **Allow anonymous sign-ins** ON and save.
   - (Also configured in `supabase/config.toml` via `enable_anonymous_sign_ins = true` for local Supabase CLI stacks.)
3. **Link the Supabase CLI** to your remote project:
   ```bash
   npx supabase login
   npx supabase link --project-ref <YOUR_PROJECT_REF>
   ```
4. **Push all database migrations**:
   ```bash
   npx supabase db push
   ```
   This applies:
   - `001_initial_schema.sql`
   - `002_rls_policies.sql`
   - `003_constraints_indexes.sql`
   - `004_database_functions.sql`
   - `005_demo_seed.sql`
   - `006_security_hardening.sql`
5. *(Optional)* **Regenerate TypeScript types from your linked database**:
   ```bash
   npx supabase gen types typescript --linked > src/types/database.types.ts
   ```

---

## 3. Environment Variables (Local & Production)

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your Supabase project URL and **Publishable (anon) Key** from **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
   ```
3. **Never** put `service_role` keys, secret keys, or database passwords in `.env.local` or any `VITE_` variable. `.env.local` is ignored by `.gitignore`.

---

## 4. Local Development & Testing

- **Start the frontend dev server**:
  ```bash
  npm install
  npm run dev
  ```
  On first load, SkillSwap automatically creates/restores a Supabase anonymous session (with no login form), bootstraps your isolated demo workspace via `bootstrap_demo_workspace()`, and loads the 5 demo members, 14 offers, 45 slots, and reconciled credit ledgers from PostgreSQL.

- **Local full Supabase stack (if Docker + Supabase CLI are installed)**:
  ```bash
  npx supabase start
  npx supabase db reset
  ```

- **Run frontend Vitest suite**:
  ```bash
  npm test
  ```

- **Run PostgreSQL 16 integration, RLS, financial, and concurrency tests**:
  ```bash
  npm run test:db
  ```

- **Verify production build**:
  ```bash
  npm run build
  ```

---

## 5. Deploy Frontend to Vercel

1. Push the repository to GitHub (confirm `.env.local` is NOT tracked).
2. Import the repository into Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add Environment Variables in Vercel **Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. `vercel.json` is preconfigured with:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
   so refreshing nested routes (`/marketplace`, `/sessions`, `/wallet`, `/mentor`, `/settings`) works without 404 errors.
5. Deploy and verify:
   - App opens immediately without a login screen.
   - Refreshing the browser preserves your anonymous session, bookings, and wallet balance.
   - Opening an incognito window creates a separate isolated workspace.

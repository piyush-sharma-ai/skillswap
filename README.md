# SkillSwap — Peer Skill Exchange & Time-Credit Platform

> **Share What You Know. Learn What You Love.**

SkillSwap is a peer-to-peer student skill exchange web application built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**, backed by **Supabase PostgreSQL** and deployed as a **Cloudflare Workers Static Assets** Single-Page Application (SPA). Students teach what they know to earn time credits and spend those credits to learn from peers — with zero money involved and a database-reconciled credit ledger.

**Candidate:** Piyush Sharma  
**Roll Number:** `2601070035` (configured in `src/config/appConfig.ts`)

---

## Architecture Overview

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7 (`BrowserRouter`).
- **Database & Backend Logic:** Supabase PostgreSQL (`@supabase/supabase-js`) with Row-Level Security (RLS) and `SECURITY DEFINER` PostgreSQL RPC functions handling atomic bookings, cancellations, completions, ratings, wallet reconciliation, and workspace resets.
- **Authentication & Isolation:** Automatic **Supabase Anonymous Authentication** (`signInAnonymously()` in `src/hooks/useAuth.ts`). Each browser visitor receives an isolated demo workspace scoped to `auth.uid()` via RLS — no login form required. *(Browser `localStorage` is used only for the dark-mode preference, Supabase auth session storage, and Vitest test-mode fixtures.)*
- **Hosting & Routing:** Cloudflare Workers Static Assets via `@cloudflare/vite-plugin` and `wrangler.jsonc` (`name: "skillswap"`, `not_found_handling: "single-page-application"`). There is no Cloudflare Worker API backend; all backend operations talk directly to Supabase.

---

## Key Features

- **Landing Dashboard (`/`)**: Hero overview, live credit/session statistics, personalized skill recommendations, upcoming schedule, recent credit activity, top mentors leaderboard, and candidate roll number banner.
- **Skill Marketplace (`/marketplace`)**: 14 seeded skill offers across 10 categories, combined search (skill title & mentor name), category & level filters, sorting (credit cost & rating), "Fully Booked" handling, and self-booking prevention.
- **Session Booking Modal**: 7-day open slots picker, server-enforced validation of booking restrictions (insufficient credits, taken slot, past slot, max 3 active bookings, overlapping times, own offer), immediate credit deduction via `book_session()`, and booking confirmation IDs (`BK-...`).
- **Credit Wallet (`/wallet`)**: 10 starting credits per member, live balance reconciled against `startingCredits + sum(ledger)` via `reconcile_workspace_wallets()`, earned/spent/refunded summary, filterable ledger table, and CSV export.
- **My Sessions (`/sessions`)**: Status tabs (`All`, `Upcoming`, `Completed`, `Cancelled`), 2-hour cancellation refund policy (`>= 2h` = 100% refund, `< 2h` = `Math.floor(cost * 0.5)`), slot reopening via `cancel_session()`, and one-time 1–5 star mentor rating via `submit_rating()`.
- **Mentor Desk (`/mentor`)**: Create validated skill offers with future time slots (`create_offer()`), add open slots (`add_offer_slot()`), view incoming bookings chronologically, and mark started sessions as `Completed` (`complete_session()`) to earn credits.
- **Demo Member Switcher & Settings (`/settings`)**: Switch seamlessly between 5 demo members inside your isolated Supabase workspace (`set_active_member()`), toggle dark mode, or reset demo workspace data (`reset_demo_workspace()`).

---

## Supabase Schema, Migrations & RPCs

Database definitions live in `supabase/migrations/`:

- `001_initial_schema.sql` — Tables (`workspaces`, `demo_members`, `offers`, `time_slots`, `bookings`, `wallet_accounts`, `wallet_transactions`, `ratings`, `offer_seed_ratings`) and views (`offer_rating_stats`, `wallet_reconciliation`).
- `002_rls_policies.sql` — `*_select_own` RLS policies isolating every table to `workspaces.owner_user_id = auth.uid()`.
- `003_constraints_indexes.sql` — Integrity constraints and performance indexes.
- `004_database_functions.sql` — Trigger guards and RPC functions (`set_active_member`, `create_offer`, `add_offer_slot`, `book_session`, `cancel_session`, `complete_session`, `submit_rating`, `reconcile_workspace_wallets`).
- `005_demo_seed.sql` — Workspace seeding and lifecycle RPCs (`bootstrap_demo_workspace`, `reset_demo_workspace`).
- `006_security_hardening.sql` — Revokes direct `INSERT`/`UPDATE`/`DELETE`/`TRUNCATE` from clients and restricts `EXECUTE` on public RPCs to `authenticated`.

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development and set your Supabase credentials:

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>
```

- **Never** commit `.env.local` (ignored by `.gitignore`).
- **Never** place `service_role` keys, secret keys, or database passwords in `VITE_*` variables.
- For Cloudflare Workers Builds, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as **Build variables** (build-time variables) because Vite inlines them into the static bundle during `npm run build`.

---

## Local Development & Testing

```bash
npm install
npm run dev
```

Additional commands:

```bash
# Run frontend Vitest unit & UI flow tests (runs in jsdom test mode)
npm test

# Run PostgreSQL 16 integration, RLS, financial, and concurrency tests
# (Requires PostgreSQL 16 binaries such as initdb, pg_ctl, and psql installed locally)
npm run test:db

# Type-check and build production static assets + dist/wrangler.json
npm run build

# Build and preview locally inside Cloudflare's workerd runtime
npm run preview
```

---

## Deploying to Cloudflare Workers

Before deploying the frontend, ensure your remote Supabase project has **Allow anonymous sign-ins** enabled and migrations `001`–`006` pushed (`npx supabase db push`). See [SUPABASE_DEPLOYMENT_GUIDE.md](./SUPABASE_DEPLOYMENT_GUIDE.md) for full setup, Cloudflare Dashboard Workers Builds steps, and free-tier considerations.

Quick summary of the Cloudflare Workers configuration:

- **Worker name:** `skillswap` (`wrangler.jsonc`)
- **SPA fallback:** `"not_found_handling": "single-page-application"` so React Router routes (`/marketplace`, `/sessions`, `/wallet`, `/mentor`, `/settings`) serve `index.html` on refresh
- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy` (or `npm run deploy` locally)

---

## Known Limitations & Free-Tier Considerations

- **Anonymous workspace lifecycle:** Clearing browser storage or opening an incognito window creates a new anonymous Supabase user and workspace; old unused anonymous workspaces remain in PostgreSQL unless pruned.
- **Build-time frontend variables:** Updating `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` requires a fresh `npm run build` and redeploy.
- **Free-tier limits:** Supabase Free tier pauses projects after 7 days of inactivity and caps database storage (500 MB) and monthly egress/auth usage; Cloudflare Workers Free plan limits daily Worker requests and monthly Workers Builds minutes.

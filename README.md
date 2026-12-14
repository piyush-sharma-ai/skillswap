# SkillSwap — Peer Skill Exchange & Time-Credit Platform

> **Share What You Know. Learn What You Love.**

SkillSwap is a peer-to-peer student skill exchange web application built with React, TypeScript, Vite, and Tailwind CSS. Students teach what they know to earn time credits and spend those credits to learn from peers — with zero money involved and a fully reconciled credit ledger.

**Candidate:** Piyush Sharma  
**Roll Number:** `2601070035` (configured in `src/config/appConfig.ts`)

---

## Key Features

- **Landing Dashboard (`/`)**: Hero overview, live credit/session statistics, personalized skill recommendations, upcoming schedule, recent credit activity, top mentors leaderboard, and visible candidate roll number footer.
- **Skill Marketplace (`/marketplace`)**: 14 seeded skill offers across 10 categories, combined search (skill title & mentor name), category & level filters, sorting (credit cost & rating), "Fully Booked" handling, and self-booking prevention.
- **Session Booking Modal**: 7-day open slots picker, real-time validation of all 6 booking restrictions (insufficient credits, taken slot, past slot, max 3 active bookings, overlapping times, own offer), immediate credit deduction, and booking confirmation screen with unique ID (`BK-...`).
- **Credit Wallet (`/wallet`)**: 10 starting credits per member, live balance reconciled against `startingCredits + sum(ledger)`, earned/spent/refunded summary, filterable ledger table, and CSV export.
- **My Sessions (`/sessions`)**: Status tabs (`All`, `Upcoming`, `Completed`, `Cancelled`), 2-hour cancellation refund policy (`>= 2h` = 100% refund, `< 2h` = `Math.floor(cost * 0.5)`), slot reopening on cancel, and one-time 1–5 star mentor rating on completed sessions.
- **Mentor Desk (`/mentor`)**: Create validated skill offers with future time slots, add open slots to existing offers, view incoming bookings sorted chronologically, and mark started sessions as `Completed` to earn credits.
- **Demo Member Switcher & Settings (`/settings`)**: Switch seamlessly between 5 demo members sharing one unified LocalStorage state, toggle dark mode, or reset demo data with confirmation.

---

## Running Locally

```bash
cd skillswap
npm install
npm run dev
```

Run automated tests and production build:

```bash
npm test
npm run build
```

---

## Deploying to Vercel

1. Push the repository to GitHub (or import the folder directly with Vercel CLI: `npx vercel`).
2. Vercel auto-detects **Vite** (`npm run build`, output directory `dist`).
3. `vercel.json` is preconfigured with SPA rewrites so direct routes (`/marketplace`, `/wallet`, `/sessions`, `/mentor`, `/settings`) work cleanly on refresh.

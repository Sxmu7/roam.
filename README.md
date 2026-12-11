# roam.

> 🇩🇪 Deutsche Kurzanleitung (Setup, Änderungen, Deployment): [ANLEITUNG.md](ANLEITUNG.md)

**Good places. Better people.** — *Go solo. Never alone.*

roam. is a social travel app that connects people whose travel plans overlap. You add where you're going and when; roam. shows you the travellers who will be in the same place at the same time, explains *why* you'd get along (no percentage scores), and — once you've arrived — lets you find good people just around the corner.

It's a mobile-first Progressive Web App built with Next.js. It runs as a **fully interactive local demo with no credentials at all**, and can be connected to Supabase for real accounts.

---

## Quick start

Requirements: Node.js 20+ (tested on 22) and npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

Open it at a phone-sized viewport (360–430px wide) for the intended experience; tablets and desktops get a three-column layout.

Two ways in:

- **Get started** → choose a language → complete the 16-step onboarding to create your own profile.
- **Already a member? Log in** → **Explore the demo** to load a ready-made traveller ("Alex") who is currently in Cartagena, with upcoming trips to Medellín, Rio and Lisbon, one existing match and one incoming like.

All state lives in `localStorage` (`roam:v1`), so it survives reloads. **You → Log out** clears it.

### Other scripts

| Command | What it does |
| --- | --- |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests (Vitest): date overlap, timezone handling, matching rules, preference filters, distance buckets, locale detection, localised place names, demo data |
| `npm run typecheck` | TypeScript check |
| `npm run db:seed` | Regenerates `supabase/seed.sql` and the all-in-one `supabase/setup.sql` after you change destinations or migrations |
| `npm run photos` | Downloads the demo photos into `public/photos/` so the app serves them itself (no Unsplash at runtime) |
| `node scripts/gen-world-dots.mjs` | Regenerates the dot-matrix world map used on trip pages (`src/data/world-dots.ts`) |

---

## Environment variables

Copy `.env.example` to `.env.local`. Everything is optional.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL. When set together with the anon key, email magic-link login is enabled and your data is mirrored to Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key. Protected by row-level security; never put the service-role key here. |
| `NEXT_PUBLIC_SITE_URL` | Public base URL for share links, sitemap and social previews. Falls back to the Vercel production domain. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only.** Used by `/api/push` to read push subscriptions. Never prefix with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Web push keys (`npx web-push generate-vapid-keys`). |
| `PUSH_WEBHOOK_SECRET` | Shared secret the Supabase database webhook sends as `x-roam-secret` to `/api/push`. |
| `ROAM_ALLOW_DEMO_SIMULATION` | Defaults to `true`. Enables the "Simulate arrival" button in Nearby so you can try it without being in Colombia. **Set to `false` in production.** |

---

## Connecting Supabase

1. Create a project at supabase.com.
2. Open **SQL Editor → New query**, paste the whole of `supabase/setup.sql` and run it. It contains every migration plus the destination catalogue and is safe to run again after an update. (With the CLI instead: `supabase db push`, then `psql "$DATABASE_URL" -f supabase/seed.sql`.)
3. Under **Authentication → URL configuration**, set the Site URL to your production URL and add `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` as redirect URLs.
4. Optional: schedule `select public.expire_nearby();` hourly with `pg_cron` to switch off Nearby visibility after trips end and purge expired Spontaneous Mode intentions.
5. Set the two `NEXT_PUBLIC_SUPABASE_*` variables and restart.
6. Make yourself an admin: `insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';` — then `/admin` shows reports and pending selfie verifications.
7. Push (optional): add a Database Webhook on `INSERT` into `public.notifications` → `POST https://<your-domain>/api/push` with header `x-roam-secret: $PUSH_WEBHOOK_SECRET`, and set the push variables above.

### Community features (migrations 0003 and 0004)

- **Moderation:** `admins`, report status, `admin_reports()`, `admin_resolve_report()` (dismiss / suspend / unsuspend). Suspended profiles disappear for everyone else. A trigger stops users from setting `verified`, `suspended` or `invited_by` themselves.
- **Selfie verification:** `verification_requests` + private `verifications` bucket (owner uploads, only admins read and delete). The admin screen deletes the selfie right after the decision.
- **Invites:** every profile gets an `invite_code`; `/invite/<code>` stores it and `claim_invite()` credits the inviter once. `my_invites()` returns the count.
- **Travel groups and meetups:** one group per destination and month (`groups`, `group_members`, `group_messages`, `events`, `event_attendees`). `join_group()` requires a stop there that month; messages and meetups are members-only; `join_event()` locks the row so capacity can't be exceeded.
- **City pages:** `city_stats()` returns only an aggregate count, hidden below 5, for `/city/<id>` (revalidated hourly).
- **Push:** `push_subscriptions` (own rows only); notifications never contain message text.

### What the database provides

- Tables: `profiles`, `spoken_languages`, `destinations`, `trips`, `trip_stops`, `likes`, `matches`, `messages`, `temporary_intentions`, `nearby_presence`, `blocks`, `reports`, `notifications`.
- **Row-level security on every table.** Messages and matches are readable only by the two participants; likes only by sender and recipient; blocked users disappear from each other's queries; `nearby_presence` has *no* select policy at all, so positions can't be read through the API.
- **Duplicates are impossible by construction:** `likes` is unique on `(from_id, to_id)`; `matches` stores the pair in canonical order (`user_a < user_b`) with a unique constraint.
- **Server-side functions** (`security definer`): `send_like` (creates the match on a mutual like), `send_message` (only between matched, unblocked users), `replace_my_trips`, `discover_upcoming` (same area + overlapping local dates, ranked by the matching priorities), `discover_nearby` (checks active trip + inside destination area + opt-in; returns **distance buckets only**), `expire_nearby`, `delete_my_account` (deletes the auth user; everything cascades).
- Demo profiles are flagged with `is_demo`, and the RLS policies prevent a real user from setting it.

### Integration status

Without Supabase variables the app is the fully local demo. With them, a signed-in member runs in **live mode** (`isLive()` in `src/lib/store.ts`):

- ✅ Magic-link sign-in (`/login` → `/auth/callback` → `/auth/continue`). Someone who finishes onboarding as a guest is asked to save their profile with an email, and their answers are uploaded after sign-in.
- ✅ Discover, Likes, Chats, Trips connections and the right rail show **real registered users** loaded by `src/lib/sync.ts` (RLS decides who is visible). Demo profiles and fake replies are switched off in live mode.
- ✅ Likes, matches, messages and invitations go through the server functions; a mutual like opens the match screen.
- ✅ Realtime: new messages, likes and matches arrive via Supabase Realtime, with a 60-second refresh as a safety net.
- ✅ Photos are uploaded to the `photos` storage bucket (each user can only write to their own folder).
- ✅ Nearby calls `discover_nearby` (distance buckets only); Spontaneous Mode is stored in `temporary_intentions` and read back through `spontaneous_nearby`. The "Simulate arrival" button is hidden in live mode.
- `supabase/setup.sql` has been run against PostgreSQL 16 + PostGIS with a two-user flow (like → match → message → invitation → block) and the RLS checks.
- A fresh project has no users, so Discover stays empty until real people sign up with overlapping trips.

---

## Product tour

| Area | Where | Notes |
| --- | --- | --- |
| Welcome | `/` | Four-scene film sequence, language selector top-right, *Skip intro*. |
| Languages | everywhere | English, Deutsch, Español, Português (Portugal), Português (Brasil), Français, Italiano, Nederlands. Detected from the device on first visit, changeable any time (welcome screen, onboarding, You). Independent of the languages you speak. |
| Onboarding | `/onboarding/1…16` | One question per screen, autosaved, back navigation keeps answers, validation (18+, required fields, privacy consent). Steps can be re-opened from **You** to edit. Photos: upload, 4:5 crop, reorder, set cover, remove (up to 6). |
| Discover | `/discover` | *Upcoming*: people at the same destination with overlapping dates, per destination. Hinge-style scrolling profile; every photo, prompt and trip can be liked individually, with an optional message. Swipe sideways or use the buttons. Filters: age, languages, travellers, flexible mode. |
| Nearby | `/discover` → *Nearby* | Locked until your trip is active. Then: explicit location permission → opt-in visibility → radius 1/5/10/25 km → approximate distance ranges only. |
| Spontaneous Mode | inside Nearby | "What's the plan tonight?" — pick activities, visible for 6/12/24 h. |
| Likes | `/likes` | Incoming and outgoing, showing exactly what was liked; like back to match; withdraw sent likes. |
| Match | modal | "Same place. Same vibe." with the shared destination and overlapping dates. |
| Trips | `/trips` | Multiple trips with multiple destinations, timeline, reorder, edit dates, flexible stops, activities, potential connections per stop. Discovery updates immediately. |
| Chats | `/chats` | Shared destination & dates under the name, activity invitations (Count me in / Suggest another time / Decline), consent-gated translation with "See original". |
| You | `/you` | Edit profile, app language, privacy toggles, blocked users, log out, delete account. |

---

## Matching

Implemented in `src/lib/matching.ts` (client demo) and `discover_upcoming` (SQL):

1. Same destination (a country-level plan such as "Colombia" matches its cities, ranked after exact cities)
2. Overlapping travel dates — inclusive, compared as **calendar dates in the destination's own timezone**
3. Proximity during active trips (Nearby, server-side only)
4. Compatible travel intentions
5. Shared languages
6. Shared interests
7. Travel style

Non-overlapping and undated plans never appear in standard Upcoming discovery. **Flexible mode** (in filters) adds undated plans and "near misses" (within a week), always ranked after real overlaps. Results are expressed as statements — "You overlap for 6 days in Rio.", "You both speak Portuguese." — rather than scores.

## Privacy & safety by design

- No location permission is requested during onboarding; Nearby asks only when you open it during an active trip.
- Distances are computed on the server (`src/app/api/nearby/route.ts`, `discover_nearby`) and only ranges (`< 1 km`, `1–5 km`, …) are returned. Coordinates, accommodation and movement history are never sent to other users; only the latest position is kept server-side, never a history.
- Nearby switches itself off when the destination period ends; matches and chats remain.
- Message translation is off until you explicitly consent, can be withdrawn, and the original is always one tap away.
- Report and block from any profile or chat; blocked users vanish from discovery, likes and chats.
- Account deletion removes everything (cascading deletes in Supabase; local data wiped).

---

## Architecture

```
src/
  app/                 Next.js App Router (welcome, login, onboarding/[step], (app)/discover|likes|trips|chats|you, api/nearby)
  components/          AppShell, BottomNavigation, PrimaryButton, OnboardingLayout, ProgressIndicator, LanguageSelector,
                       DestinationPicker, TravelDatePicker, SelectionCard, ProfileCard, ProfilePrompt, CompatibilityCard,
                       LikeButton, MatchModal, TripTimeline, ActivityInvitation, NearbyDiscovery, SpontaneousMode,
                       FilterSheet, ChatBubble, …
  data/                Destinations, demo profiles (fictional), demo account, server-only demo positions
  i18n/                next-intl config (cookie-based locale, Accept-Language detection)
  lib/                 store (localStorage + useSyncExternalStore), matching, dates, geo, schemas (Zod), Supabase clients
messages/              One JSON catalogue per language
supabase/              Schema, RLS, functions, seed
tests/                 Vitest unit tests
public/                PWA icons and service worker
```

- **Design tokens** live as CSS variables in `src/app/globals.css` and are exposed to Tailwind v4 via `@theme inline` (`bg-sand`, `text-forest`, `bg-matcha`, `text-papaya`, …). Components use only these tokens.
- **Typography:** Manrope (UI) and Playfair Display (editorial), loaded with `next/font`.
- **Motion:** Motion for React, 250–350 ms transitions, spring selections, 0.97 press scale; `MotionConfig reducedMotion="user"` plus a CSS fallback respect reduced-motion settings.
- **Forms:** React Hook Form + Zod for name and birthday; per-step Zod validation for the rest.
- **PWA:** web manifest, maskable icon, and a small service worker (registered in production builds) that caches the app shell.

## Legal, analytics and errors

- `/legal/imprint`, `/legal/privacy`, `/legal/terms` — German (binding) and English templates in `src/content/legal.ts`. Fill in the `LEGAL` block and have them reviewed before launch.
- Vercel Web Analytics and Speed Insights are included (cookie-free); enable them in the Vercel project.
- Client errors are sent to `/api/log` and appear in Vercel Logs as `[roam/client-error]` (no query strings, capped size and rate).

## Photography

Demo photos are referenced from Unsplash (Unsplash License) with a film-style treatment. If they can't load — offline, or a restricted network — every image falls back to a locally generated, film-toned illustration, so the app always works without external assets. User photos stay on the device in demo mode. For a production launch, replace the demo set with your own licensed imagery or self-host it.

## Deployment

**Vercel (recommended)**

1. Push the repository and import it in Vercel (framework preset: Next.js).
2. Add the environment variables (set `ROAM_ALLOW_DEMO_SIMULATION=false`).
3. Add `https://<your-domain>/auth/callback` to Supabase's redirect URLs.
4. Deploy.

**Any Node host:** `npm ci && npm run build && npm start` (port via `PORT`). The app needs a Node runtime for `/api/nearby` and the auth callback.

## Demo data

23 fictional travellers in `src/data/profiles.ts` (Medellín, Cartagena, Rio, Cusco, Lima, Lisbon, Bali, Bangkok, Barcelona, Mexico City, …). Dates are relative to today so the demo always has an active trip. Some overlap with you, some deliberately don't (to show filtering), one has flexible plans, and two have already liked you. Every one is labelled **Demo profile** in the UI.

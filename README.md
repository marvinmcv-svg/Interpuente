# InterPuente

Spanish–English medical-interpreter training PWA. Practice only: never use with real patient audio or data.

Stack: Next.js 15 (App Router), Tailwind v4 + shadcn/ui, next-intl, Drizzle ORM, Supabase (Postgres + Auth), ts-fsrs, OpenNext on Cloudflare Workers.

## Local setup

Requirements: Node 20+, Docker.

```bash
npm install
cp .env.example .env.local   # fill in values; local Supabase defaults are printed by `supabase start`
npx supabase start           # local Postgres, Auth and Mailpit (http://127.0.0.1:54324)
npm run db:reset             # applies supabase/migrations (schema + RLS)
npm run db:seed              # 50 terms, 23 scenarios, 55 written mock questions, shared decks
npm run admin:create -- you@example.com
npm run dev
```

Sign-up is off: the app is invite-only. Admins invite users from **Admin → Users**. Sign-in uses a magic link (locally, open it in Mailpit). Invitation links work once and expire; a colleague whose link expired can enter their email on the sign-in page to get a new one.

Feedback sent with the in-app button appears in **Admin → Feedback**. AI spending per person is in **Admin → AI spend**; once someone reaches `AI_MONTHLY_CAP_USD`, AI features stop for them until the next month.

## Checks

```bash
npm run typecheck
npm run lint
npm run test:e2e
```

`npm run test:lighthouse` checks accessibility and PWA scores on a phone (needs `npm run build && npm start` running, after the e2e suite has created its test accounts). Set `THEME=dark` for the dark theme.

If the Playwright browser version doesn't match, point the tests at an installed Chromium with `PW_CHROMIUM_PATH=/path/to/chromium`.

## Schema changes

Edit `db/schema.ts`, then `npm run db:generate`. Hand-written RLS policies live in their own `supabase/migrations` files. Scores, progress and AI spend can only be written by the app server, not through Supabase's REST API (`public.is_server()`).

## Deploy (Cloudflare Workers)

```bash
npm run deploy
```

Live at https://interpuente.marvinmcv.workers.dev. `GET /api/health` says whether it can reach its database and whether file storage is set up.

- **Build from a checkout without `.env.local`**, with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set to the values in `wrangler.jsonc`. They are fixed at build time, so a local value would end up in the live app.
- **Database:** hosted Supabase, reached through the Hyperdrive config `interpuente-db` (query caching off, 14 connections; Supabase allows 15) as the limited `interpuente_app` role. The hosted schema was created in one step, as the migration `interpuente_schema`, so mark the files in `supabase/migrations` as applied (`supabase migration repair`) before using `npm run db:push`.
- **Files:** recordings and note photos go to the Workers KV namespace bound as `FILES` and are only served by `/api/files`, from the signed-in user's own folder. The free plan holds 1 GB and 1,000 saves a day; past that, drills work but files aren't kept. Local dev and tests use local Supabase Storage.
- **Signing in:** people set a password in Settings and use it with their email. Emailed sign-in links are hidden (`EMAIL_LINKS=off` in `wrangler.jsonc`) until the Supabase dashboard has the live address as Site URL and `supabase/templates/*.html` as email templates. Invitations need the same.
- **Sign-ups:** a database trigger (`invite_only` migration) refuses any account that wasn't invited or created by an admin, whatever the Auth settings say.
- **Secrets:** `SUPABASE_SECRET_KEY` (needed for invitations), plus `ANTHROPIC_API_KEY` when real AI is turned on.

Open choices are marked `TODO(marvin)` in `.env.example` and `wrangler.jsonc`.

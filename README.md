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

See `TODO(marvin)` items in `.env.example` and `wrangler.jsonc` for the hosted Supabase project, secrets and build-time public variables. Copy `supabase/templates/*.html` into the hosted project's email templates and disable sign-ups there.

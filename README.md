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
npm run db:seed              # 50 terms, 3 scenarios, 10 written mock questions, shared decks
npm run admin:create -- you@example.com
npm run dev
```

Sign-up is off: the app is invite-only. Admins invite users from **Admin → Users**. Sign-in uses a magic link (locally, open it in Mailpit).

## Checks

```bash
npm run typecheck
npm run lint
npm run test:e2e
```

If the Playwright browser version doesn't match, point the tests at an installed Chromium with `PW_CHROMIUM_PATH=/path/to/chromium`.

## Schema changes

Edit `db/schema.ts`, then `npm run db:generate`. Hand-written RLS policies live in `supabase/migrations/*_rls_policies.sql`.

## Deploy (Cloudflare Workers)

```bash
npm run deploy
```

See `TODO(marvin)` items in `.env.example` and `wrangler.jsonc` for the hosted Supabase project, secrets and build-time public variables. Copy `supabase/templates/*.html` into the hosted project's email templates and disable sign-ups there.

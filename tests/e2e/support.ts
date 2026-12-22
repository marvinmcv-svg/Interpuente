import { createClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";
import postgres from "postgres";
import { config } from "dotenv";

config({ path: ".env.local" });

export const USERS = {
  admin: "admin@interpuente.test",
  learner: "learner@interpuente.test",
  other: "other.learner@interpuente.test",
} as const;

export function adminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function sql() {
  return postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
}

export async function userId(email: string): Promise<string> {
  const db = sql();
  const [row] = await db`select id from auth.users where email = ${email}`;
  await db.end();
  return row!.id as string;
}

/** Signs in through the real /auth/confirm route using an admin-generated magic link. */
export async function loginAs(page: Page, email: string) {
  const { data, error } = await adminClient().auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  await page.goto(`/auth/confirm?token_hash=${data.properties.hashed_token}&type=magiclink`);
  await page.waitForURL((url) => !url.pathname.startsWith("/auth") && !url.pathname.startsWith("/login"));
}

/** Wipe a learner's study state so tests start from zero. */
export async function resetLearner(email: string) {
  const id = await userId(email);
  const db = sql();
  await db`delete from public.card_reviews where user_id = ${id}`;
  await db`delete from public.card_states where user_id = ${id}`;
  await db`delete from public.decks where owner_id = ${id}`;
  await db`delete from public.note_pads where user_id = ${id}`;
  await db`delete from public.attempts where user_id = ${id}`;
  await db`delete from public.symbols where user_id = ${id}`;
  await db`delete from public.level_progress where user_id = ${id}`;
  await db`delete from public.live_sessions where user_id = ${id}`;
  await db`delete from public.exam_attempts where user_id = ${id}`;
  await db`delete from public.exam_checklist where user_id = ${id}`;
  await db`delete from public.feedback where user_id = ${id}`;
  await db`delete from public.ai_usage where user_id = ${id}`;
  await db`update public.profiles set current_level = 1 where id = ${id}`;
  await db.end();
}

/** Removes an account completely (for invitation tests). */
export async function deleteAccount(email: string) {
  const db = sql();
  await db`delete from auth.users where email = ${email}`;
  await db.end();
}

/** Puts the learner at a level (as if they had passed the checkpoints below it). */
export async function setLevel(email: string, level: number) {
  const id = await userId(email);
  const db = sql();
  await db`update public.profiles set current_level = ${level} where id = ${id}`;
  await db.end();
}

const MAILPIT = "http://127.0.0.1:54324";

export async function clearMailbox() {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: "DELETE" });
}

/** Waits for the newest email to `email` and returns the first link in it. */
export async function latestLinkFor(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const body = (await res.json()) as { messages: { ID: string }[] };
    const first = body.messages?.[0];
    if (first) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${first.ID}`)).json()) as { HTML: string };
      const href = msg.HTML.match(/href="([^"]+)"/)?.[1];
      if (href) return href.replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No email arrived for ${email}`);
}

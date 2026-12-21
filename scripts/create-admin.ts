/**
 * Bootstraps the first admin (there is no public sign-up).
 *
 *   npm run admin:create -- marvin@example.com           # sends an invitation email
 *   npm run admin:create -- marvin@example.com --no-email  # creates the user silently (local dev)
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and DATABASE_URL.
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { profiles } from "../db/schema";

async function main() {
  const [email, flag] = process.argv.slice(2);
  if (!email) throw new Error("Usage: create-admin <email> [--no-email]");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret || !process.env.DATABASE_URL) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and DATABASE_URL must be set");
  }
  const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: list } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  let user = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!user) {
    const res =
      flag === "--no-email"
        ? await supabase.auth.admin.createUser({ email, email_confirm: true })
        : await supabase.auth.admin.inviteUserByEmail(email);
    if (res.error) throw res.error;
    user = res.data.user ?? undefined;
  }
  if (!user) throw new Error("Could not create or find the user");

  const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  const db = drizzle(client);
  await db.update(profiles).set({ role: "admin" }).where(eq(profiles.id, user.id));
  await client.end();
  console.log(`${email} is an admin.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

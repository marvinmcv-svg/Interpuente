import { execSync } from "node:child_process";
import { adminClient, sql, USERS } from "./support";

/** Creates the test accounts (admin + two learners) and seeds content. Idempotent. */
export default async function globalSetup() {
  execSync("npx tsx scripts/seed.ts", { stdio: "inherit", env: { ...process.env, DOTENV_CONFIG_PATH: ".env.local" } });
  const supabase = adminClient();
  const { data } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  for (const email of Object.values(USERS)) {
    if (!data?.users.some((u) => u.email === email)) {
      const { error } = await supabase.auth.admin.createUser({ email, email_confirm: true });
      if (error) throw error;
    }
  }
  const db = sql();
  await db`update public.profiles set role = 'admin' where id = (select id from auth.users where email = ${USERS.admin})`;
  await db`update public.profiles set role = 'learner', ui_language = 'en' where id in (select id from auth.users where email in (${USERS.learner}, ${USERS.other}))`;
  // Leave no drafts or test imports from earlier runs.
  await db`delete from public.terms where english like 'e2e %' or english like 'mock term %'`;
  await db.end();
}

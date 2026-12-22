import type postgres from "postgres";
import { expect, test } from "@playwright/test";
import { loginAs, sql, userId, USERS } from "./support";

/** Row-level security, checked directly in Postgres as each user. */
test.describe("row-level security", () => {
  test("a learner cannot read or change another learner's data", async () => {
    const a = await userId(USERS.learner);
    const b = await userId(USERS.other);
    const db = sql();
    const [term] = await db`select id from public.terms where english = 'heart'`;
    // Give learner B some private rows.
    await db`insert into public.card_states (user_id, term_id, direction, due) values (${b}, ${term!.id}, 'en_es', now())
             on conflict do nothing`;
    await db`insert into public.ai_usage (user_id, job, cost_usd) values (${b}, 'e2e', 0.01)`;

    const asUser = async <T>(uid: string, fn: (tx: postgres.TransactionSql) => Promise<T>) =>
      db.begin(async (tx) => {
        await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: uid, role: "authenticated" })}, true)`;
        await tx`set local role authenticated`;
        return fn(tx);
      });

    const seen = await asUser(a, (tx) => tx`select user_id from public.card_states where user_id = ${b}`);
    expect(seen).toHaveLength(0);
    const spend = await asUser(a, (tx) => tx`select * from public.ai_usage where user_id = ${b}`);
    expect(spend).toHaveLength(0);
    const profiles = await asUser(a, (tx) => tx`select id from public.profiles`);
    expect(profiles.map((p) => p.id)).toEqual([a]);

    // Writing a row for someone else is rejected.
    await expect(
      asUser(a, (tx) => tx`insert into public.card_states (user_id, term_id, direction, due) values (${b}, ${term!.id}, 'es_en', now())`),
    ).rejects.toThrow(/row-level security/);

    // A learner cannot promote themselves or edit shared content.
    await expect(asUser(a, (tx) => tx`update public.profiles set role = 'admin' where id = ${a}`)).rejects.toThrow(
      /Only admins can change roles/,
    );
    const edited = await asUser(a, (tx) => tx`update public.terms set spanish = 'x' where english = 'heart' returning id`);
    expect(edited).toHaveLength(0);
    // Drafts are hidden from learners.
    const drafts = await asUser(a, (tx) => tx`select id from public.terms where status <> 'published'`);
    expect(drafts).toHaveLength(0);

    await db`delete from public.ai_usage where job = 'e2e'`;
    await db.end();
  });

  test("learners cannot open the admin area", async ({ page }) => {
    await loginAs(page, USERS.learner);
    await page.goto("/admin");
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
  });

  test("API keys never reach the browser", async ({ page }) => {
    await loginAs(page, USERS.learner);
    const scripts = new Set<string>();
    page.on("request", (req) => {
      if (req.url().includes("/_next/static/") && req.url().endsWith(".js")) scripts.add(req.url());
    });
    await page.goto("/glossary");
    await page.waitForLoadState("networkidle");
    expect(scripts.size).toBeGreaterThan(0);
    // Download each script separately: a response body is lost if the page navigates first.
    const bodies = await Promise.all([...scripts].map(async (url) => (await page.request.get(url)).text()));
    const secret = process.env.SUPABASE_SECRET_KEY!;
    for (const body of bodies) {
      expect(body).not.toContain(secret);
      expect(body).not.toContain("ANTHROPIC_API_KEY");
      expect(body).not.toContain("SUPABASE_SECRET_KEY");
    }
  });
});


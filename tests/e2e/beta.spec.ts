import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { adminClient, clearMailbox, deleteAccount, latestLinkFor, loginAs, resetLearner, sql, userId, USERS } from "./support";

const INVITEE = "new.colleague@interpuente.test";

test.describe("invitations", () => {
  test.beforeEach(async () => {
    await deleteAccount(INVITEE);
    await clearMailbox();
  });
  test.afterAll(() => deleteAccount(INVITEE));

  test("admin invites; the colleague picks a language and name, and joins", async ({ page, browser }) => {
    await loginAs(page, USERS.admin);
    await page.goto("/admin?tab=users");
    await page.getByLabel("Email").fill(INVITEE);
    await page.getByRole("button", { name: "Send invitation" }).click();
    await expect(page.getByText(`Invitation sent to ${INVITEE}.`)).toBeVisible();
    await expect(page.getByTestId("pending-invite").filter({ hasText: INVITEE })).toBeVisible();

    const link = await latestLinkFor(INVITEE);
    // An email scanner opening the link first must not use it up.
    await fetch(link);

    const guest = await (await browser.newContext()).newPage();
    await guest.goto(link);
    await expect(guest).toHaveURL(/\/invite\?token_hash=/);
    await guest.getByRole("button", { name: "Español" }).click();
    await expect(guest.getByRole("heading", { name: "Tienes una invitación" })).toBeVisible();
    await guest.getByLabel("Tu nombre").fill("Ana Prueba");
    await guest.getByRole("button", { name: "Unirme a InterPuente" }).click();
    await expect(guest).toHaveURL("/");
    await expect(guest.locator("html")).toHaveAttribute("lang", "es");
    const db = sql();
    const [profile] = await db`select name, ui_language, role from public.profiles where id = ${await userId(INVITEE)}`;
    await db.end();
    expect(profile).toMatchObject({ name: "Ana Prueba", ui_language: "es", role: "learner" });
    // A used link explains itself.
    const again = await (await browser.newContext()).newPage();
    await again.goto(link);
    await again.getByLabel("Your name").fill("Someone");
    await again.getByRole("button", { name: "Join InterPuente" }).click();
    await expect(again.getByRole("heading", { name: "This invitation has expired" })).toBeVisible();

    // Now a member: inviting them again says so.
    await page.goto("/admin?tab=users");
    await expect(page.getByTestId("pending-invite").filter({ hasText: INVITEE })).toHaveCount(0);
    await page.getByLabel("Email").fill(INVITEE);
    await page.getByRole("button", { name: "Send invitation" }).click();
    await expect(page.getByText("That person has already joined.")).toBeVisible();
  });

  test("an expired invitation: asking for a sign-in link sends a new invitation", async ({ page }) => {
    const { error } = await adminClient().auth.admin.inviteUserByEmail(INVITEE);
    expect(error).toBeNull();
    await latestLinkFor(INVITEE);
    await clearMailbox();
    await new Promise((r) => setTimeout(r, 1_200)); // resend throttle (1 s locally)
    await page.goto("/login");
    await page.getByLabel("Email").fill(INVITEE);
    await page.getByRole("button", { name: "Send sign-in link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await page.goto(await latestLinkFor(INVITEE));
    await page.getByLabel("Your name").fill("Late Colleague");
    await page.getByRole("button", { name: "Join InterPuente" }).click();
    await expect(page).toHaveURL("/");
  });

  test("admin cancels a pending invitation", async ({ page }) => {
    await adminClient().auth.admin.inviteUserByEmail(INVITEE);
    await loginAs(page, USERS.admin);
    await page.goto("/admin?tab=users");
    await page.getByRole("button", { name: `Cancel the invitation to ${INVITEE}` }).click();
    await expect(page.getByTestId("pending-invite").filter({ hasText: INVITEE })).toHaveCount(0);
    const db = sql();
    expect(await db`select 1 from auth.users where email = ${INVITEE}`).toHaveLength(0);
    await db.end();
  });
});

test("feedback: a learner sends it, the admin sees and resolves it", async ({ page, browser }) => {
  await resetLearner(USERS.learner);
  await loginAs(page, USERS.learner);
  await page.goto("/glossary");
  await page.getByTestId("feedback-open").click();
  const dialog = page.getByTestId("feedback-dialog");
  await dialog.getByText("Wrong content").click();
  await dialog.getByLabel("Your message").fill("e2e: the example is wrong");
  await dialog.getByTestId("feedback-send").click();
  await expect(page.getByTestId("feedback-sent")).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();

  const admin = await (await browser.newContext()).newPage();
  await loginAs(admin, USERS.admin);
  await admin.goto("/admin?tab=feedback");
  const item = admin.getByTestId("feedback-item").filter({ hasText: "e2e: the example is wrong" });
  await expect(item).toContainText("/glossary");
  await expect(item).toContainText("Wrong content");
  await item.getByRole("button", { name: "Mark as done" }).click();
  await expect(item.getByRole("button", { name: "Reopen" })).toBeVisible();
});

test("AI spend cap: over the limit, AI stops, the learner is told, and the rest works", async ({ page }) => {
  await resetLearner(USERS.learner);
  const id = await userId(USERS.learner);
  const db = sql();
  const [term] = await db`select id from public.terms where english = 'heart'`;
  await loginAs(page, USERS.learner);
  const speak = () => page.request.get(`/api/speak?item=term:${term!.id}:en`);
  expect((await speak()).status()).toBe(200);
  await expect(page.getByTestId("ai-limit-banner")).toHaveCount(0);

  // Last month's spending doesn't count.
  await db`insert into public.ai_usage (user_id, job, cost_usd, created_at) values (${id}, 'e2e', 50, now() - interval '40 days')`;
  expect((await speak()).status()).toBe(200);

  await db`insert into public.ai_usage (user_id, job, cost_usd) values (${id}, 'e2e', 5)`;
  const blocked = await speak();
  expect(blocked.status()).toBe(402);
  expect(await blocked.json()).toEqual({ error: "ai_cap_reached" });

  await page.goto("/practice/ethics");
  await expect(page.getByTestId("ai-limit-banner")).toBeVisible();
  await page.getByTestId("option-0").click();
  await page.getByTestId("check").click();
  await expect(page.getByTestId("feedback")).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByTestId("ai-usage")).toContainText("$5.00 of $5.00");
  await expect(page.getByTestId("ai-usage")).toContainText("Limit reached");
  await db`delete from public.ai_usage where user_id = ${id}`;
  await db.end();
});

test("learners can't forge scores, spend or levels through Supabase's REST API", async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const { data: link } = await adminClient().auth.admin.generateLink({ type: "magiclink", email: USERS.learner });
  const c = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { data } = await c.auth.verifyOtp({ type: "magiclink", token_hash: link.properties!.hashed_token });
  const user_id = data.user!.id;
  const rls = /row-level security/;
  expect((await c.from("attempts").select("id")).error).toBeNull();
  expect((await c.from("attempts").insert({ user_id, drill_type: "x", score: 100, xp: 999 })).error?.message).toMatch(rls);
  expect((await c.from("exam_attempts").insert({ user_id, type: "written", score: 100, passed: true })).error?.message).toMatch(rls);
  expect((await c.from("ai_usage").insert({ user_id, job: "x", cost_usd: 1 })).error?.message).toMatch(rls);
  expect((await c.from("level_progress").insert({ user_id, level: 5 })).error?.message).toMatch(rls);
  expect((await c.from("profiles").update({ current_level: 5 }).eq("id", user_id)).error?.message).toMatch(/checkpoints/);
});

test("a dropped connection shows an error and keeps the drill going", async ({ page, context }) => {
  await resetLearner(USERS.learner);
  await loginAs(page, USERS.learner);
  await page.goto("/practice/ethics");
  await page.getByTestId("option-0").click();
  await context.setOffline(true);
  await page.getByTestId("check").click();
  await expect(page.getByText("Something went wrong. Please try again.")).toBeVisible();
  await context.setOffline(false);
  await page.getByTestId("check").click();
  await expect(page.getByTestId("feedback")).toBeVisible();
});

test("missing pages and empty screens say what to do next", async ({ page }) => {
  await resetLearner(USERS.learner);
  await loginAs(page, USERS.learner);
  await page.goto("/decks/00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { name: "Page not found." })).toBeVisible();
  for (const path of ["/notes/notebook", "/notes/symbols", "/captions/sessions"]) {
    await page.goto(path);
    await expect(page.getByTestId("empty-state"), path).toBeVisible();
  }
  await page.goto("/decks");
  await page.getByRole("link", { name: /^My deck/ }).click();
  await expect(page.getByTestId("empty-state")).toContainText("This deck is empty");
  await page.getByRole("link", { name: "Open glossary" }).click();
  await expect(page).toHaveURL("/glossary");
});

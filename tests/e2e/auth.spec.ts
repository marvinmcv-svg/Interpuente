import { expect, test } from "@playwright/test";
import { adminClient, clearMailbox, deleteAccount, latestLinkFor, loginAs, sql, USERS } from "./support";

test.describe("login", () => {
  test("signed-out visitors are sent to the login page", async ({ page }) => {
    await page.goto("/glossary");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  });

  test("an invited user signs in with a magic link", async ({ page }) => {
    await clearMailbox();
    await page.goto("/login");
    await page.getByLabel("Email").fill(USERS.learner);
    await page.getByRole("button", { name: "Send sign-in link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

    const link = await latestLinkFor(USERS.learner);
    expect(link).toContain("/auth/confirm?token_hash=");
    await page.goto(link);

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("navigation", { name: "Main navigation" }).first()).toBeVisible();
    await expect(page.getByText("Level 1").first()).toBeVisible();
  });

  test("an address without an invitation gets no account and no hint", async ({ page }) => {
    await clearMailbox();
    await page.goto("/login");
    await page.getByLabel("Email").fill("stranger@interpuente.test");
    await page.getByRole("button", { name: "Send sign-in link" }).click();
    // Same response as for invited users, so the form can't reveal who is registered.
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    const res = await fetch("http://127.0.0.1:54324/api/v1/search?query=to:stranger@interpuente.test");
    const body = (await res.json()) as { messages: unknown[] };
    expect(body.messages).toHaveLength(0);
  });

  test("an invalid sign-in link shows an error", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=not-a-real-token&type=magiclink");
    await expect(page).toHaveURL(/\/login\?error=link/);
    await expect(page.getByText("That sign-in link is invalid or has expired.")).toBeVisible();
  });

  test("a user sets a password in Settings, then signs in with it", async ({ page, browser }) => {
    const email = "password.user@interpuente.test";
    await deleteAccount(email);
    await adminClient().auth.admin.createUser({ email, email_confirm: true });
    await loginAs(page, email);
    await page.goto("/settings");
    await page.getByLabel("New password").fill("puente-practica-42");
    await page.getByLabel("New password").press("Enter");
    await expect(page.getByText("Password saved.")).toBeVisible();

    const other = await (await browser.newContext()).newPage();
    await other.goto("/login?next=/glossary");
    await other.getByLabel("Email").fill(email);
    await other.getByLabel("Password").fill("wrong-password");
    await other.getByLabel("Password").press("Enter");
    await expect(other.getByText("That email and password don't match.")).toBeVisible();
    await expect(other.getByLabel("Email")).toHaveValue(email);
    await other.getByLabel("Password").fill("puente-practica-42");
    await other.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(other).toHaveURL(/\/glossary/);
    await deleteAccount(email);
  });

  test("the database refuses accounts nobody invited, even if Auth allows sign-ups", async () => {
    const db = sql();
    await expect(
      db`insert into auth.users (id, email) values (gen_random_uuid(), 'walk.in@interpuente.test')`,
    ).rejects.toThrow("invite-only");
    await db.end();
  });
});

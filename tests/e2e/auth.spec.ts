import { expect, test } from "@playwright/test";
import { clearMailbox, latestLinkFor, USERS } from "./support";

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
});

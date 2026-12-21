import { expect, test } from "@playwright/test";
import { loginAs, USERS } from "./support";

test.describe("glossary", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, USERS.learner);
  });

  test("searches in English and Spanish, accent-insensitive", async ({ page }) => {
    await page.goto("/glossary");
    const search = page.getByLabel("Search the glossary");
    const results = page.getByTestId("glossary-term");
    await expect(results.first()).toBeVisible();

    await search.fill("kidney");
    await expect(results.filter({ hasText: "riñón" }).first()).toBeVisible();

    await search.fill("corazon"); // no accent
    await expect(results).toHaveCount(1);
    await expect(results.first()).toContainText("heart");

    await search.fill("monga"); // Caribbean regional variant of "flu"
    await expect(results).toHaveCount(1);
    await expect(results.first()).toContainText("flu");

    await search.fill("zzzz-nothing");
    await expect(page.getByText("No terms match")).toBeVisible();
  });

  test("flags false cognates and abbreviations", async ({ page }) => {
    await page.goto("/glossary");
    await page.getByRole("button", { name: "False cognates" }).click();
    const results = page.getByTestId("glossary-term");
    await expect(results).toHaveCount(6);
    await expect(results.filter({ hasText: "embarrassed" }).getByText("False cognate")).toBeVisible();

    await page.getByRole("button", { name: "Abbreviations" }).click();
    await expect(results).toHaveCount(6);
    const bp = results.filter({ hasText: "BP" });
    await bp.getByRole("button", { name: "Details" }).click();
    await expect(bp.getByText("blood pressure", { exact: true })).toBeVisible();
  });

  test("works offline after the first load", async ({ page, context }) => {
    await page.goto("/glossary");
    await expect(page.getByTestId("glossary-term").first()).toBeVisible();
    // Wait until the service worker controls the page (a reload after activation
    // guarantees it), so the glossary page and its data get cached.
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect
      .poll(
        async () => {
          await page.reload();
          await expect(page.getByTestId("glossary-term").first()).toBeVisible();
          return page.evaluate(() => !!navigator.serviceWorker.controller);
        },
        { timeout: 20_000 },
      )
      .toBe(true);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText("Offline — showing the saved glossary.")).toBeVisible();
    await page.getByLabel("Search the glossary").fill("higado");
    await expect(page.getByTestId("glossary-term")).toHaveCount(1);
    await expect(page.getByTestId("glossary-term").first()).toContainText("liver");
    await context.setOffline(false);
  });
});

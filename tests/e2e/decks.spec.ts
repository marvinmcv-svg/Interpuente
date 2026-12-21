import { expect, test } from "@playwright/test";
import { loginAs, resetLearner, USERS } from "./support";

test.describe("decks", () => {
  test.beforeEach(async ({ page }) => {
    await resetLearner(USERS.learner);
    await loginAs(page, USERS.learner);
  });

  test("adds a glossary term to the personal deck", async ({ page }) => {
    await page.goto("/glossary");
    await page.getByLabel("Search the glossary").fill("bladder");
    const term = page.getByTestId("glossary-term").filter({ hasText: "vejiga" });
    await term.getByRole("button", { name: "Add to deck" }).click();
    await expect(term.getByRole("status")).toHaveText("Added to My deck");
    await expect(term.getByRole("button", { name: "Added" })).toBeVisible();

    // Adding again is harmless.
    await term.getByRole("button", { name: "Added" }).click();
    await expect(term.getByRole("status")).toHaveText("Already in My deck");

    await page.goto("/decks");
    await page.getByRole("link", { name: /My deck/ }).first().click();
    await expect(page.getByRole("heading", { name: "My deck" })).toBeVisible();
    await expect(page.getByTestId("deck-terms")).toContainText("bladder");
    await expect(page.getByTestId("deck-terms")).toContainText("vejiga");
  });

  test("chooses between decks when the learner has more than one", async ({ page }) => {
    await page.goto("/decks");
    await page.getByPlaceholder("New deck").fill("Cardiology week");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("link", { name: /Cardiology week/ })).toBeVisible();

    await page.goto("/glossary");
    await page.getByLabel("Search the glossary").fill("artery");
    const term = page.getByTestId("glossary-term").filter({ hasText: "arteria" });
    await term.getByRole("button", { name: "Add to deck" }).click();
    await page.getByRole("menuitem", { name: "Cardiology week" }).click();
    await expect(term.getByRole("status")).toHaveText("Added to Cardiology week");
  });
});

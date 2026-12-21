import { expect, test } from "@playwright/test";
import { loginAs, USERS } from "./support";

test.describe("admin", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, USERS.admin);
  });

  test("imports a CSV batch, reviews it and publishes it", async ({ page }) => {
    await page.goto("/admin?tab=import");
    await page.getByLabel("Content type").selectOption("terms");
    await page.getByLabel("Format").selectOption("csv");
    await page.getByRole("textbox", { name: "Content" }).fill(
      [
        "english,spanish,definition,example_en,example_es,body_system,level,is_false_cognate",
        'e2e sprained ankle,e2e esguince de tobillo,"An injury to the ligaments of the ankle.",I twisted my ankle.,Me torcí el tobillo.,musculoskeletal,2,false',
        ",missing english,,,,,,",
      ].join("\n"),
    );
    await page.getByRole("button", { name: "Import" }).click();
    await expect(page.getByText("Imported 1 draft.")).toBeVisible();
    await expect(page.getByText("Rows with problems")).toBeVisible();

    await page.goto("/admin?tab=review");
    const draft = page.getByTestId("draft-term").filter({ hasText: "e2e sprained ankle" });
    await expect(draft).toBeVisible();
    await draft.getByRole("button", { name: "Publish" }).click();
    await expect(draft).toHaveCount(0);

    await page.goto("/glossary");
    await page.getByLabel("Search the glossary").fill("esguince");
    await expect(page.getByTestId("glossary-term")).toContainText("e2e sprained ankle");
  });

  test("generates drafts with the AI adapter (mock) for review", async ({ page }) => {
    await page.goto("/admin?tab=generate");
    await page.getByLabel("Topic").fill("cardiology");
    await page.getByLabel("How many").fill("2");
    await page.getByRole("button", { name: "Generate drafts" }).click();
    await expect(page.getByText("Created 2 drafts.")).toBeVisible();
    await page.goto("/admin?tab=review");
    await expect(page.getByTestId("draft-term").filter({ hasText: "mock term" })).toHaveCount(2);
    for (const draft of await page.getByTestId("draft-term").filter({ hasText: "mock term" }).all()) {
      await draft.getByRole("button", { name: "Reject" }).first().click();
    }
  });

  test("shows people and AI spend", async ({ page }) => {
    await page.goto("/admin?tab=users");
    await expect(page.getByText(USERS.learner, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send invitation" })).toBeVisible();
    await page.goto("/admin?tab=spend");
    await expect(page.getByText("Monthly cap per user: $5.00")).toBeVisible();
  });
});

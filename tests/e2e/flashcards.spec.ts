import { expect, test } from "@playwright/test";
import { loginAs, resetLearner, sql, userId, USERS } from "./support";

test.describe("flashcards", () => {
  test.beforeEach(async ({ page }) => {
    await resetLearner(USERS.learner);
    await loginAs(page, USERS.learner);
  });

  test("runs a full FSRS review session", async ({ page }) => {
    // Build a two-term personal deck through the UI.
    await page.goto("/glossary");
    for (const [en, es] of [
      ["stomach", "estómago"],
      ["BP", "PA"],
    ]) {
      await page.getByLabel("Search the glossary").fill(en);
      const term = page.getByTestId("glossary-term").filter({ hasText: es }).first();
      await term.getByRole("button", { name: "Add to deck" }).click();
      await expect(term.getByRole("status")).toHaveText("Added to My deck");
    }

    // stomach: EN→ES, ES→EN, audio. BP (abbreviation): EN→ES, ES→EN, abbreviation→full term. = 6 new cards.
    await page.goto("/review");
    const progress = page.getByRole("progressbar");
    await expect(progress).toHaveAttribute("aria-valuemax", "6");

    // First card: mark "Again" so it returns at the end of the session (7 reviews in all).
    await page.getByRole("button", { name: "Show answer" }).click();
    await expect(page.getByTestId("card-answer")).toBeVisible();
    await page.getByRole("button", { name: /^Again/ }).click();

    let reviews = 1;
    const showAnswer = page.getByRole("button", { name: "Show answer" });
    const complete = page.getByTestId("session-complete");
    for (;;) {
      await expect(showAnswer.or(complete)).toBeVisible();
      if (await complete.isVisible()) break;
      await showAnswer.click();
      await page.getByRole("button", { name: /^Good/ }).click();
      reviews++;
      expect(reviews).toBeLessThan(10);
    }
    expect(reviews).toBe(7);
    await expect(page.getByRole("heading", { name: "Session complete!" })).toBeVisible();
    await expect(page.getByText("You reviewed 7 cards.")).toBeVisible();

    // FSRS state and review log were saved for this learner only.
    const db = sql();
    const id = await userId(USERS.learner);
    const [states] = await db`select count(*)::int as n from public.card_states where user_id = ${id}`;
    const [log] = await db`select count(*)::int as n from public.card_reviews where user_id = ${id}`;
    const [future] = await db`select count(*)::int as n from public.card_states where user_id = ${id} and due > now()`;
    await db.end();
    expect(states!.n).toBe(6);
    expect(log!.n).toBe(7);
    expect(future!.n).toBe(6);

    // Nothing new or due remains in the personal deck.
    await page.goto("/review");
    await expect(page.getByRole("heading", { name: "Nothing to review" })).toBeVisible();
  });
});

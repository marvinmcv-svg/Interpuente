import { expect, test } from "@playwright/test";
import { loginAs, resetLearner, sql, userId, USERS } from "./support";

test.describe("live captions", () => {
  test.beforeEach(async ({ page }) => {
    await resetLearner(USERS.learner);
    await loginAs(page, USERS.learner);
  });

  test("mock STT streams a scripted visit; highlights, save-to-deck and session review work", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/practice");
    await page.getByTestId("captions-entry").click();
    await expect(page).toHaveURL("/captions");
    await expect(page.getByTestId("practice-banner")).toHaveText("Practice only. Do not use on real patient calls.");

    await page.getByTestId("start-captions").click();
    await expect(page.getByTestId("caption-status")).toHaveText("Listening…");

    // The mock adapter "hears" one scripted line per 3-second chunk.
    const lines = page.getByTestId("caption-line");
    await expect(lines).toHaveCount(4, { timeout: 30_000 });
    await page.getByTestId("pause-captions").click();
    await expect(page.getByTestId("caption-status")).toContainText("Paused");
    // Pausing sends the chunk that was being recorded, so a fifth line may arrive.
    await expect(page.getByTestId("caption-status")).toHaveAttribute("data-pending", "0");
    const n = await lines.count();
    expect([4, 5]).toContain(n);

    // Language detected and translated, side by side.
    await expect(lines.nth(0)).toHaveAttribute("data-lang", "en");
    await expect(lines.nth(0)).toContainText("Buenos días, soy la doctora Rivera.");
    await expect(lines.nth(1)).toHaveAttribute("data-lang", "es");
    await expect(lines.nth(1)).toContainText("Since Tuesday I have had chest pain");

    // Highlights: dates, times, body parts, drugs, doses, numbers.
    const second = lines.nth(1);
    await expect(second.locator("[data-kind=date]").first()).toHaveText("martes");
    await expect(second.locator("[data-kind=body]").first()).toHaveText("pecho");
    await expect(second.locator("[data-kind=time]").first()).toHaveText("a las 3 de la tarde");
    const fourth = lines.nth(3);
    await expect(fourth.locator("[data-kind=drug]").first()).toHaveText("ibuprofeno");
    await expect(fourth.locator("[data-kind=dose]").first()).toHaveText("400 mg");
    await expect(fourth.locator("[data-kind=number]").first()).toHaveText("8");

    // Tap a plain word: not in the glossary.
    await lines.nth(0).locator("[data-word=morning]").click();
    await expect(page.getByTestId("term-sheet")).toContainText("This word is not in the glossary yet.");
    await page.getByRole("button", { name: "Close" }).click();

    // Tap a highlighted drug: glossary entry, add to deck.
    await fourth.locator("[data-kind=drug]").first().click();
    const sheet = page.getByTestId("term-sheet");
    await expect(sheet.getByRole("heading")).toHaveText("ibuprofen · ibuprofeno");
    await sheet.getByRole("button", { name: "Add to deck" }).click();
    await expect(sheet.getByRole("status")).toHaveText("Added to My deck");
    await sheet.getByRole("button", { name: "Close" }).click();

    // End: saved session opens for review.
    await page.getByTestId("end-captions").click();
    await expect(page).toHaveURL(/\/captions\/sessions\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("saved-terms")).toContainText("ibuprofen · ibuprofeno");
    const review = page.getByTestId("caption-line");
    await expect(review).toHaveCount(n);
    await review.nth(1).getByTestId("mark-difficult").click();
    await expect(review.nth(1).getByTestId("mark-difficult")).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Difficult (1)" }).click();
    await expect(review).toHaveCount(1);
    await expect(review.first()).toContainText("Desde el martes");

    // Stored: lines, the difficult mark, the saved term, and the term in the personal deck.
    const db = sql();
    const id = await userId(USERS.learner);
    await expect
      .poll(async () => {
        const [s] = await db`select (lines->1->>'difficult')::boolean as d from public.live_sessions where user_id = ${id}`;
        return s?.d;
      })
      .toBe(true);
    const [session] = await db`
      select jsonb_array_length(lines)::int as n, lines->1->>'language' as lang, saved_term_ids from public.live_sessions where user_id = ${id}`;
    const [ibu] = await db`select id from public.terms where english = 'ibuprofen'`;
    const [inDeck] = await db`
      select count(*)::int as n from public.deck_terms dt join public.decks d on d.id = dt.deck_id
      where d.owner_id = ${id} and d.is_personal and dt.term_id = ${ibu!.id}`;
    await db.end();
    expect(session!.n).toBe(n);
    expect(session!.lang).toBe("es");
    expect(session!.saved_term_ids).toEqual([ibu!.id]);
    expect(inDeck!.n).toBe(1);

    // Listed with the other sessions.
    await page.goto("/captions/sessions");
    await expect(page.getByTestId("session-list")).toContainText(`${n} lines · 1 difficult · 1 saved`);
  });
});

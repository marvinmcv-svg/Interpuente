import { expect, test, type Page } from "@playwright/test";
import { loginAs, resetLearner, sql, userId, USERS } from "./support";

type Item = { id: string; domain: string; answer_index: number; options: string[] };

async function startWritten(page: Page) {
  await page.goto("/exam");
  await page.getByTestId("mock-card-written").getByRole("link", { name: "Start a mock" }).click();
  await page.getByTestId("start-written").click();
  await page.waitForURL(/\/exam\/written\/[0-9a-f-]{36}$/);
  return page.url().split("/").pop()!;
}

/** The drawn questions, in the order the runner shows them. */
async function drawnItems(examId: string): Promise<Item[]> {
  const db = sql();
  const [row] = await db`select details from public.exam_attempts where id = ${examId}`;
  const ids = (row!.details as { itemIds: string[] }).itemIds;
  const items = await db`select id, domain, answer_index, options from public.exam_items where id = any(${ids})`;
  await db.end();
  const byId = new Map(items.map((i) => [i.id as string, i as unknown as Item]));
  return ids.map((id) => byId.get(id)!);
}

test.describe("NBCMI prep", () => {
  test.beforeEach(async () => {
    await resetLearner(USERS.learner);
  });

  test("full written mock: timer, scoring, domain results, missed terms to flashcards", async ({ page }) => {
    await loginAs(page, USERS.learner);
    const examId = await startWritten(page);
    const items = await drawnItems(examId);

    // 51 questions drawn by domain weight (61% / 15% / 24%).
    expect(items).toHaveLength(51);
    const count = (d: string) => items.filter((i) => i.domain === d).length;
    expect([count("medical_knowledge"), count("ethics"), count("roles_culture_legislation")]).toEqual([31, 8, 12]);

    // 75-minute countdown that keeps running.
    const timer = page.getByTestId("exam-timer");
    await expect(timer).toHaveText(/^7[45]:\d\d$/);
    const first = await timer.textContent();
    await expect(timer).not.toHaveText(first!, { timeout: 5_000 });

    // Answer every question: miss the last 11 medical-knowledge items, get the rest right.
    const mk = items.map((it, i) => (it.domain === "medical_knowledge" ? i : -1)).filter((i) => i >= 0);
    const wrong = new Set(mk.slice(-11));
    for (let i = 0; i < items.length; i++) {
      const it = items[i]!;
      await expect(page.getByTestId("question-number")).toHaveText(`Question ${i + 1} of 51`);
      const choice = wrong.has(i) ? (it.answer_index + 1) % it.options.length : it.answer_index;
      await page.getByTestId(`option-${choice}`).click();
      await expect(page.getByTestId(`option-${choice}`)).toHaveAttribute("aria-checked", "true");
      if (i + 1 < items.length) await page.getByTestId("next-question").click();
    }
    await page.getByTestId("question-map-toggle").click();
    await expect(page.getByTestId("question-map-toggle")).toHaveText(/51\/51/);
    await page.getByTestId("finish-exam").click();
    await expect(page.getByText("All questions answered. Submit your exam?")).toBeVisible();
    await page.getByTestId("confirm-submit").click();

    // 40 of 51 = 78.4%, above the 75% pass mark.
    const result = page.getByTestId("written-result");
    await expect(result).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("exam-outcome")).toHaveText("Passed!");
    await expect(page.getByTestId("exam-score")).toHaveText("78");
    await expect(result).toContainText("40 of 51 correct");
    await expect(page.getByTestId("domain-medical_knowledge")).toContainText("20/31");
    await expect(page.getByTestId("domain-ethics")).toContainText("8/8");
    await expect(page.getByTestId("domain-roles_culture_legislation")).toContainText("12/12");
    await expect(page.getByTestId("missed-list").locator("li")).toHaveCount(11);

    // Saved, and the missed questions' glossary terms are in the personal deck.
    const db = sql();
    const id = await userId(USERS.learner);
    const [row] = await db`select score, passed, finished_at, details from public.exam_attempts where id = ${examId}`;
    expect(row!.score).toBeCloseTo(78.4, 1);
    expect(row!.passed).toBe(true);
    expect(row!.finished_at).not.toBeNull();
    const added = (row!.details as { addedTermIds: string[] }).addedTermIds;
    expect(added.length).toBeGreaterThan(0);
    const [deck] = await db`
      select count(*)::int as n from public.deck_terms dt join public.decks d on d.id = dt.deck_id
      where d.owner_id = ${id} and d.is_personal and dt.term_id = any(${added})`;
    expect(deck!.n).toBe(added.length);
    await db.end();
    await expect(page.getByTestId("added-terms").locator("li")).toHaveCount(added.length);

    // Readiness dashboard: one passing written mock, not yet ready.
    await page.goto("/exam");
    const card = page.getByTestId("mock-card-written");
    await expect(card).toContainText("1 of 2 passes in a row");
    await expect(card.getByRole("img", { name: /Written mock scores: 1 mock/ })).toBeVisible();
    await expect(page.getByTestId("readiness")).toContainText("Not ready yet");
    await expect(page.getByTestId("weakest-domains")).toContainText("Medical knowledge");
    await expect(page.getByTestId("recent-mocks")).toContainText("78% · Pass");
  });

  test("written mock submits itself when the time runs out", async ({ page }) => {
    await page.clock.install();
    await loginAs(page, USERS.learner);
    const examId = await startWritten(page);
    const [it] = await drawnItems(examId);
    await page.getByTestId(`option-${it!.answer_index}`).click();

    await page.clock.fastForward(75 * 60_000 + 1_000);
    await expect(page.getByTestId("written-result")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("exam-outcome")).toHaveText("Not yet");
    await expect(page.getByTestId("written-result")).toContainText("1 of 51 correct");
    await expect(page.getByTestId("missed-list")).toContainText("No answer");
  });

  test("short oral mock: segments play once, exam-mode pad, scored at the end", async ({ page }) => {
    test.setTimeout(240_000);
    await loginAs(page, USERS.learner);
    await page.goto("/exam/oral");
    await expect(page.getByTestId("practice-banner")).toHaveText("Practice only. Do not use on real patient calls.");
    await page.getByTestId("start-oral-short").click();
    await page.waitForURL(/\/exam\/oral\/[0-9a-f-]{36}$/);
    const examId = page.url().split("/").pop()!;

    const db = sql();
    const [row] = await db`select variant, details from public.exam_attempts where id = ${examId}`;
    const units = (row!.details as { units: { kind: string; items: string[] }[] }).units;
    expect(row!.variant).toBe("short");
    expect(units.map((u) => u.kind)).toEqual(["consecutive", "consecutive", "sight"]);
    const segments = units.reduce((n, u) => n + u.items.length, 0);

    let wrote = false;
    for (let s = 0; s < segments; s++) {
      await expect(page.getByText(`Segment ${s + 1} of ${segments}`)).toBeVisible();
      await expect(page.getByTestId("practice-banner")).toBeVisible();
      const record = page.getByTestId("start-recording");
      if (s < segments - 1) {
        // Consecutive: no text to reveal, one play only, record unlocks after listening.
        await expect(page.getByText("Show text")).toHaveCount(0);
        await expect(record).toBeDisabled();
        await page.getByTestId("play-audio").click();
        await expect(record).toBeEnabled({ timeout: 30_000 });
        await expect(page.getByTestId("play-audio")).toBeDisabled();
        await expect(page.getByText("Played (one listen only)")).toBeVisible();

        const pad = page.getByTestId("note-pad");
        await expect(pad).toHaveAttribute("data-mode", "exam");
        await expect(pad.getByRole("button", { name: /undo/i })).toHaveCount(0);
        if (!wrote) {
          const box = (await page.getByTestId("pad-canvas").boundingBox())!;
          await page.mouse.move(box.x + 30, box.y + 30);
          await page.mouse.down();
          await page.mouse.move(box.x + 110, box.y + 70, { steps: 6 });
          await page.mouse.up();
          wrote = true;
        }
      } else {
        // Sight translation: the English form is shown.
        await expect(page.getByTestId("source-text")).toBeVisible();
      }
      await record.click();
      await expect(page.getByTestId("stop-recording")).toBeVisible();
      await page.waitForTimeout(700);
      await page.getByTestId("stop-recording").click();
    }

    const result = page.getByTestId("oral-result");
    await expect(result).toBeVisible({ timeout: 60_000 });
    const score = Number(await page.getByTestId("exam-score").textContent());
    expect(score).toBeGreaterThan(0);
    await expect(page.getByTestId("domain-consecutive")).toBeVisible();
    await expect(page.getByTestId("domain-sight")).toBeVisible();
    await expect(page.getByTestId("unit-list").locator("li")).toHaveCount(3);
    await expect(result).toContainText("Short runs do not count toward the ready signal.");

    const id = await userId(USERS.learner);
    const [done] = await db`select score, passed, finished_at from public.exam_attempts where id = ${examId}`;
    expect(done!.finished_at).not.toBeNull();
    expect(Math.round(done!.score)).toBe(score);
    expect(done!.passed).toBe(score >= 70);
    const [att] = await db`select count(*)::int as n from public.attempts where user_id = ${id} and drill_type in ('oral-mock', 'oral-mock-sight')`;
    expect(att!.n).toBe(segments);
    const [pads] = await db`select count(*)::int as n from public.note_pads where user_id = ${id} and mode = 'exam' and drill_type = 'oral-mock'`;
    expect(pads!.n).toBe(1);
    await db.end();

    // Short runs are listed but do not count toward readiness.
    await page.goto("/exam");
    await expect(page.getByTestId("mock-card-oral")).toContainText("0 of 2 passes in a row");
    await expect(page.getByTestId("recent-mocks")).toContainText("Short run");
  });

  test("registration checklist is saved per learner", async ({ page }) => {
    await loginAs(page, USERS.learner);
    await page.goto("/exam");
    await page.getByTestId("checklist-link").click();
    await expect(page.getByTestId("requirements-note")).toContainText(
      "Requirements can change. Check certifiedmedicalinterpreters.org before registering.",
    );
    await expect(page.getByText("does not replace the 40-hour medical interpreter training course")).toBeVisible();
    await expect(page.getByTestId("checklist-progress")).toHaveText("0 of 7 done");
    await page.getByText("Valid government ID").click();
    await page.getByText("40-hour training certificate").click();
    await expect(page.getByTestId("checklist-progress")).toHaveText("2 of 7 done");
    await expect(page.getByTestId("check-id")).toBeChecked();

    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByTestId("checklist-progress")).toHaveText("2 of 7 done");
    await expect(page.getByTestId("check-course")).toBeChecked();
    await page.getByText("Valid government ID").click();
    await expect(page.getByTestId("checklist-progress")).toHaveText("1 of 7 done");

    const db = sql();
    const id = await userId(USERS.learner);
    await expect.poll(async () => (await db`select item from public.exam_checklist where user_id = ${id}`).map((r) => r.item)).toEqual(["course"]);
    await db.end();
  });
});

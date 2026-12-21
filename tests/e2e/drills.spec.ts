import { expect, test } from "@playwright/test";
import { loginAs, resetLearner, setLevel, sql, userId, USERS } from "./support";

test.describe("drills", () => {
  test.beforeEach(async () => {
    await resetLearner(USERS.learner);
  });

  test("record and replay: interpret a line, get it scored, keep the notes", async ({ page }) => {
    await setLevel(USERS.learner, 4);
    await loginAs(page, USERS.learner);

    await page.goto("/practice");
    await page.getByRole("link", { name: /Record and replay/ }).click();
    await page.getByRole("link", { name: /Chest pain at triage/ }).click();

    // Microphone screen: the practice-only banner is shown.
    await expect(page.getByTestId("practice-banner")).toHaveText("Practice only. Do not use on real patient calls.");

    // Hear the line (mock text-to-speech).
    await page.getByTestId("play-audio").click();
    await expect(page.getByText("Playing…").or(page.getByText("Play again"))).toBeVisible();

    // A few strokes on the note pad beside the drill.
    const canvas = page.getByTestId("pad-canvas");
    const box = (await canvas.boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 60, { steps: 8 });
    await page.mouse.up();

    // Record (fake microphone), stop, submit.
    await page.getByTestId("start-recording").click();
    await expect(page.getByTestId("stop-recording")).toBeVisible();
    await page.waitForTimeout(1200);
    await page.getByTestId("stop-recording").click();
    await page.getByTestId("submit-recording").click();

    // Side-by-side result. The mock transcriber drops one word, so there is an omission.
    const result = page.getByTestId("attempt-result");
    await expect(result).toBeVisible({ timeout: 20_000 });
    await expect(result.getByText("Expected")).toBeVisible();
    await expect(result.getByText("You said")).toBeVisible();
    await expect(result).toContainText("Hola, soy la enfermera");
    await expect(page.getByTestId("error-list")).toContainText("Omission");
    await expect(result.locator("mark[data-error=omission]").first()).toBeVisible();
    const score = Number(await page.getByTestId("attempt-score").textContent());
    expect(score).toBeGreaterThan(50);
    expect(score).toBeLessThan(100);
    await expect(result.locator("audio")).toHaveAttribute("src", /recordings/);

    // Saved: the attempt, its recording in the learner's own folder, and the linked pad.
    const db = sql();
    const id = await userId(USERS.learner);
    const [attempt] = await db`select id, drill_type, score, xp, recording_path, item_key from public.attempts where user_id = ${id}`;
    expect(attempt!.drill_type).toBe("record-replay");
    expect(attempt!.score).toBe(score);
    expect(attempt!.xp).toBeGreaterThan(0);
    expect(attempt!.recording_path).toMatch(new RegExp(`^${id}/`));
    expect(attempt!.item_key).toMatch(/^scenario:.+:0$/);
    const [object] = await db`select count(*)::int as n from storage.objects where bucket_id = 'recordings' and name = ${attempt!.recording_path}`;
    expect(object!.n).toBe(1);
    const [pad] = await db`select count(*)::int as n from public.note_pads where attempt_id = ${attempt!.id} and jsonb_array_length(strokes) > 0`;
    expect(pad!.n).toBe(1);
    await db.end();

    // XP shows in the stats bar once back in the app.
    await page.getByTestId("continue").click();
    await page.goto("/practice");
    await expect(page.getByTestId("xp-total")).toContainText(String(attempt!.xp));
    await expect(page.getByTestId("weekly-summary")).toContainText("Omission");
  });

  test("speed match: a full timed game is scored and earns XP", async ({ page }) => {
    await setLevel(USERS.learner, 2);
    await loginAs(page, USERS.learner);
    await page.goto("/practice/speed-match");
    await page.getByTestId("start-game").click();

    const board = page.getByTestId("speed-board");
    const complete = page.getByTestId("drill-complete");
    for (let guard = 0; guard < 20; guard++) {
      await expect(board.or(complete)).toBeVisible();
      if (await complete.isVisible()) break;
      const left = board.locator("button[data-side=en]:not([disabled])").first();
      if ((await left.count()) === 0) {
        await page.waitForTimeout(400); // next round loading
        continue;
      }
      const pair = await left.getAttribute("data-pair");
      await left.click();
      await board.locator(`button[data-side=es][data-pair="${pair}"]`).click();
    }
    await expect(complete).toBeVisible();
    await expect(page.getByTestId("game-score")).toHaveText("Score: 100/100");

    const db = sql();
    const id = await userId(USERS.learner);
    const [row] = await db`select drill_type, score, xp from public.attempts where user_id = ${id}`;
    await db.end();
    expect(row!.drill_type).toBe("speed-match");
    expect(row!.score).toBe(100);
    expect(row!.xp).toBe(15);
  });

  test("locked drills redirect to the practice hub", async ({ page }) => {
    await loginAs(page, USERS.learner);
    await page.goto("/practice/record-replay");
    await expect(page).toHaveURL(/\/practice\?locked=record-replay/);
    await expect(page.getByRole("status")).toContainText("unlocks at level 4");
  });
});

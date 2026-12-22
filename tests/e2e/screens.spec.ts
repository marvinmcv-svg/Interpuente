import { expect, test } from "@playwright/test";
import { loginAs, resetLearner, setLevel, USERS } from "./support";

/** Every screen renders without errors (learner with all levels unlocked). */
const SCREENS = [
  "/",
  "/practice",
  "/levels/1",
  "/levels/3",
  "/practice/ethics",
  "/practice/false-friends",
  "/practice/catch-the-dose",
  "/practice/speed-match",
  "/practice/shadowing",
  "/practice/memory-span",
  "/practice/sight-translation",
  "/practice/record-replay",
  "/notes",
  "/notes/lessons/idea-not-word",
  "/notes/lessons/symbol-bank",
  "/notes/pad",
  "/notes/pad?mode=exam",
  "/notes/notebook",
  "/notes/symbols",
  "/notes/exercises/symbol-drill",
  "/notes/exercises/read-back",
  "/notes/exercises/photo-review",
  "/notes/exercises/growing-segments",
  "/notes/exercises/notes-vs-memory",
  "/checkpoint/5",
  "/decks",
  "/glossary",
  "/review",
  "/captions",
  "/captions/sessions",
  "/exam",
  "/exam/checklist",
  "/exam/written",
  "/exam/oral",
  "/settings",
];

test("all practice and notes screens render", async ({ page }) => {
  test.setTimeout(120_000);
  await resetLearner(USERS.learner);
  await setLevel(USERS.learner, 5);
  await loginAs(page, USERS.learner);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of SCREENS) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBeLessThan(400);
    await expect(page.locator("main").first(), path).toBeVisible();
    await expect(page.getByTestId("error-screen"), path).toHaveCount(0);
    await expect(page.getByText("Application error"), path).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("ethics: answer a scenario and see the explanation", async ({ page }) => {
  await resetLearner(USERS.learner);
  await loginAs(page, USERS.learner);
  await page.goto("/practice/ethics");
  await page.getByTestId("option-0").click();
  await page.getByTestId("check").click();
  await expect(page.getByTestId("feedback")).toBeVisible();
  await expect(page.getByTestId("feedback")).toContainText(/Correct!|Not quite/);
});

test("level 1 checkpoint: the quiz is graded on the server", async ({ page }) => {
  await resetLearner(USERS.learner);
  await loginAs(page, USERS.learner);
  await page.goto("/levels/1");
  await page.getByTestId("start-checkpoint").click();
  await expect(page).toHaveURL("/checkpoint/1");
  // Answer every question with the first option; the result depends on luck,
  // so only check that it is graded and stored.
  const result = page.getByTestId("checkpoint-result");
  const first = page.locator("[data-testid=option-0]:not([disabled])");
  for (let i = 0; i < 20; i++) {
    await expect(first.or(result)).toBeVisible();
    if (await result.isVisible()) break;
    await first.click();
    await page.getByTestId("check").click();
    await expect(page.getByTestId("check").or(result)).toBeVisible();
  }
  await expect(page.getByTestId("checkpoint-result")).toContainText(/You scored \d+%/);
});

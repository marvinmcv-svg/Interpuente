import { expect, test, type Locator, type Page } from "@playwright/test";
import { loginAs, resetLearner, sql, userId, USERS } from "./support";

/** Draws a stroke on the canvas between two points given as fractions of its size. */
async function stroke(page: Page, canvas: Locator, from: [number, number], to: [number, number]) {
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * from[0], box.y + box.height * from[1]);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * to[0], box.y + box.height * to[1], { steps: 10 });
  await page.mouse.up();
}

/** Counts dark (ink) pixels on a canvas. */
async function inkPixels(canvas: Locator) {
  return canvas.evaluate((el: HTMLCanvasElement) => {
    const d = el.getContext("2d")!.getImageData(0, 0, el.width, el.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i]! < 100 && d[i + 1]! < 100 && d[i + 2]! < 100) n++;
    return n;
  });
}

test.describe("note pad", () => {
  test.beforeEach(async ({ page }) => {
    await resetLearner(USERS.learner);
    await loginAs(page, USERS.learner);
  });

  test("writes on the pad, saves it, and replays it with the scrubber", async ({ page }) => {
    await page.goto("/notes/pad");
    const canvas = page.getByTestId("pad-canvas");
    await expect(canvas).toBeVisible();
    await stroke(page, canvas, [0.1, 0.1], [0.5, 0.12]);
    await page.waitForTimeout(800);
    await stroke(page, canvas, [0.1, 0.3], [0.6, 0.35]);
    expect(await inkPixels(canvas)).toBeGreaterThan(50);

    await page.getByTestId("save-pad").click();
    await expect(page).toHaveURL(/\/notes\/notebook\/[0-9a-f-]{36}$/);

    // The end of the timeline shows everything; the start shows nothing.
    const replay = page.getByTestId("playback-canvas");
    await expect.poll(() => inkPixels(replay)).toBeGreaterThan(50);
    const full = await inkPixels(replay);
    await page.getByTestId("pad-scrubber").fill("0");
    await expect.poll(() => inkPixels(replay)).toBe(0);

    // Playing it back draws the strokes again over time.
    await page.getByTestId("playback-toggle").click();
    await expect.poll(() => inkPixels(replay), { timeout: 10_000 }).toBeGreaterThanOrEqual(full * 0.9);

    // Export as PDF.
    const download = page.waitForEvent("download");
    await page.getByTestId("export-pdf").click();
    expect((await download).suggestedFilename()).toMatch(/^interpuente-notes-\d{4}-\d{2}-\d{2}\.pdf$/);

    // Listed in the notebook, with per-point timestamps stored.
    await page.goto("/notes/notebook");
    await expect(page.getByTestId("notebook-list")).toContainText("Free practice");
    const db = sql();
    const id = await userId(USERS.learner);
    const [pad] = await db`select strokes, page_count from public.note_pads where user_id = ${id}`;
    await db.end();
    const strokes = pad!.strokes as { points: { t: number }[] }[];
    expect(strokes).toHaveLength(2);
    expect(strokes[1]!.points[0]!.t).toBeGreaterThan(strokes[0]!.points[0]!.t);
  });

  test("selects a drawn region and saves it to the symbol bank", async ({ page }) => {
    await page.goto("/notes/pad");
    const canvas = page.getByTestId("pad-canvas");
    // An arrow-like symbol.
    await stroke(page, canvas, [0.2, 0.2], [0.4, 0.2]);
    await stroke(page, canvas, [0.35, 0.17], [0.4, 0.2]);

    await page.getByRole("button", { name: "Select a symbol" }).click();
    await expect(page.getByText("Drag a box around a symbol")).toBeVisible();
    await stroke(page, canvas, [0.15, 0.13], [0.45, 0.27]);
    await page.getByLabel("What does this symbol mean?").fill("leads to");
    await page.getByRole("button", { name: "Save symbol" }).click();
    await expect(page.getByText("Saved to your symbol bank.")).toBeVisible();

    await page.goto("/notes/symbols");
    await expect(page.getByTestId("symbol-meaning")).toHaveText(["leads to"]);
    await expect(page.getByRole("img", { name: "leads to" })).toBeVisible();

    const db = sql();
    const id = await userId(USERS.learner);
    const [row] = await db`select meaning, jsonb_array_length(strokes) as n from public.symbols where user_id = ${id}`;
    await db.end();
    expect(row!.meaning).toBe("leads to");
    expect(row!.n).toBe(2);
  });
});

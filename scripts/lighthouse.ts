/**
 * Lighthouse PWA + accessibility checks on an emulated phone, signed in as the
 * test learner. Needs a production build running on http://localhost:3000 and
 * the e2e accounts (run the Playwright suite once to create them). Don't run it
 * at the same time as the suite: they share the learner account.
 *
 *   npm run test:lighthouse            # light theme
 *   THEME=dark npm run test:lighthouse
 *
 * Lighthouse is pinned to v11: version 12 removed the PWA category.
 */
import { spawn } from "node:child_process";
import { chromium, type BrowserContext } from "@playwright/test";
import { loginAs, setLevel, USERS } from "../tests/e2e/support";

const BASE = "http://localhost:3000";
const FIRST_PORT = 9333;
const WORKERS = 3;
const SIGNED_OUT = ["/login", "/invite?token_hash=example", "/offline"];
const PAGES = [
  "/",
  "/practice",
  "/practice/ethics",
  "/practice/record-replay",
  "/practice/catch-the-dose",
  "/captions",
  "/notes",
  "/notes/pad",
  "/review",
  "/glossary",
  "/decks",
  "/exam",
  "/exam/written",
  "/exam/oral",
  "/exam/checklist",
  "/settings",
  "/levels/1",
];

type Cookie = Parameters<BrowserContext["addCookies"]>[0][number];
type Job = { base: string; port: number; pages: string[]; cookies: Cookie[] };

function run(job: Job): Promise<boolean> {
  return new Promise((resolve) => {
    spawn("node", ["scripts/lighthouse-worker.mjs"], {
      stdio: "inherit",
      env: { ...process.env, LIGHTHOUSE_JOB: JSON.stringify(job) },
    }).on("exit", (code) => resolve(code === 0));
  });
}

async function main() {
  const theme: Cookie = { name: "theme", value: process.env.THEME === "dark" ? "dark" : "light", url: BASE };
  await setLevel(USERS.learner, 5);
  try {
    // One sign-in, shared by the workers: each new sign-in link cancels the one before it.
    const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH });
    const context = await browser.newContext({ baseURL: BASE });
    await loginAs(await context.newPage(), USERS.learner);
    const session = await context.cookies();
    await browser.close();

    const jobs: Job[] = Array.from({ length: WORKERS }, (_, w) => ({
      base: BASE,
      port: FIRST_PORT + w,
      pages: PAGES.filter((_, i) => i % WORKERS === w),
      cookies: [...session, theme],
    }));
    jobs.push({ base: BASE, port: FIRST_PORT + WORKERS, pages: SIGNED_OUT, cookies: [theme] });
    const passed = await Promise.all(jobs.map(run));
    if (passed.includes(false)) process.exitCode = 1;
  } finally {
    await setLevel(USERS.learner, 1);
  }
}

void main();

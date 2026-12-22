/**
 * Audits a few pages with Lighthouse. Started by scripts/lighthouse.ts.
 * Plain JavaScript on purpose: tsx rewrites functions that Lighthouse runs in the page.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";

const { base, port, pages, cookies } = JSON.parse(process.env.LIGHTHOUSE_JOB);

async function audit(path) {
  const { lhr } = await lighthouse(base + path, {
    port,
    onlyCategories: ["accessibility", "pwa"],
    disableStorageReset: true, // keep the sign-in cookie
    logLevel: "error",
  });
  const score = (id) => Math.round((lhr.categories[id]?.score ?? 0) * 100);
  const wanted = path.split("?")[0];
  const landed = new URL(lhr.finalDisplayedUrl).pathname;
  const ok = score("accessibility") === 100 && score("pwa") === 100 && landed === wanted && !lhr.runtimeError;
  const out = [
    `${ok ? "✓" : "✗"} ${path.padEnd(28)} accessibility ${score("accessibility")}  PWA ${score("pwa")}${landed === wanted ? "" : `  landed on ${landed}`}`,
  ];
  for (const category of ["accessibility", "pwa"]) {
    for (const ref of lhr.categories[category].auditRefs) {
      const a = lhr.audits[ref.id];
      if (!ref.weight || a.score === null || a.score >= 1) continue;
      out.push(`    ${a.id}: ${a.title}`);
      for (const { node } of (a.details?.items ?? []).slice(0, 6)) {
        if (node) out.push(`      ${node.snippet?.slice(0, 160)}\n        ${node.explanation?.split("\n")[1]?.trim().slice(0, 200)}`);
      }
    }
  }
  console.log(out.join("\n"));
  return ok;
}

const profile = mkdtempSync(join(tmpdir(), "interpuente-lh-"));
const context = await chromium.launchPersistentContext(profile, {
  executablePath: process.env.PW_CHROMIUM_PATH,
  args: [`--remote-debugging-port=${port}`],
});
try {
  await context.addCookies(cookies);
  for (const p of pages) if (!(await audit(p))) process.exitCode = 1;
} finally {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
}

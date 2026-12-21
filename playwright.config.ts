import { defineConfig, devices } from "@playwright/test";

const PORT = 3000;

/**
 * E2E tests run against a production build (`next build && next start`) and the
 * local Supabase stack (`npx supabase start`). AI adapters use their mocks.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 60_000,
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    // Must match the Supabase site_url so email links point back here.
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    // Use a preinstalled Chromium when the environment provides one
    // (e.g. PW_CHROMIUM_PATH=/opt/pw-browsers/chromium); otherwise Playwright's own.
    // Fake microphone (a test tone) so recording drills run without hardware.
    launchOptions: {
      ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
    },
    permissions: ["microphone"],
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: {
      LLM_PROVIDER: "mock",
      STT_PROVIDER: "mock",
      TTS_PROVIDER: "mock",
    },
  },
});

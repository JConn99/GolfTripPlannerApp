import nextEnv from "@next/env";
import { defineConfig, devices } from "@playwright/test";

// Browser tests for the website and web app. They need a running Supabase (the local stack in CI:
// `supabase start`) and NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY pointing at it.
// Never point them at the hosted dev project: they create accounts and trips.
const PORT = 3100;

// Guard: refuse to run against anything but a local Supabase. Env comes from the shell (CI) or .env.local.
nextEnv.loadEnvConfig(process.cwd());
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(supabaseUrl)) {
  throw new Error(
    `Browser tests only run against a local Supabase (http://127.0.0.1:54321), not "${supabaseUrl || "(unset)"}". ` +
      "Start one with `npx supabase start` and point NEXT_PUBLIC_SUPABASE_URL at it.",
  );
}

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Runs the existing build: CI builds first; locally, build against the local stack (see PROJECT.md).
    command: `npx next start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Never reuse a server someone else started: it might be built against the hosted project.
    reuseExistingServer: false,
    timeout: 60_000,
  },
});

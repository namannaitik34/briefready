import { defineConfig, devices } from "@playwright/test";

const url = process.env.BASE_URL;
const port = 3123;

/** Runs against the production build, or against BASE_URL when it is set. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 40_000,
  reporter: "list",
  use: { baseURL: url ?? `http://127.0.0.1:${port}`, channel: process.env.BROWSER_CHANNEL, screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: url ? undefined : { command: `npx next start -p ${port}`, port, env: { ADAPTION_API_KEY: "", ANTHROPIC_API_KEY: "", OLLAMA_URL: "" }, reuseExistingServer: false },
});

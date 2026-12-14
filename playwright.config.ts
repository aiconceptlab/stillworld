import { defineConfig } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdtempSync } from "node:fs";
const baseURL = "http://127.0.0.1:3221";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 45000,
  expect: { timeout: 6000 },
  workers: 1,
  reporter: "line",
  use: { baseURL, reducedMotion: "reduce", actionTimeout: 5500 },
  webServer: {
    command: "npm start",
    url: baseURL,
    env: {
      PORT: "3221",
      STILLWORLD_DATA: mkdtempSync(join(tmpdir(), "stillworld-ui-")),
      GEMINI_API_KEY: "",
      FAL_KEY: "",
      ACTIVITY_GEMINI_API_KEY: "",
      ACTIVITY_FAL_KEY: "",
    },
  },
});

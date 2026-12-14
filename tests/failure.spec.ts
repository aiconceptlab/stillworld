import { test, expect } from "@playwright/test";
test("failed remote creation offers a new local game without posting another job", async ({
  page,
}) => {
  let charges = 0;
  await page.route("**/api/studio", (route) =>
    route.fulfill({
      json: {
        configured: true,
        estimate: 0.9,
        model: "fixture",
        image: 0.1,
        gemini: 0.12,
        jobs: [
          {
            id: "fake",
            title: "Interrupted story",
            genre: "horror",
            mode: "live",
            calls: [],
            status: "failed",
            stage: "Planning",
            reservedCost: 0.12,
            estimatedCost: 0.9,
            budget: 0.9,
            completedTasks: 0,
            totalTasks: 10,
            outstanding: 0.9,
            canResume: false,
            revision: 0,
            redo: false,
            difficulty: "standard",
            error: "Invalid response.",
          },
        ],
      },
    }),
  );
  await page.route("**/api/adventures", (route) => {
    charges++;
    return route.abort();
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Creator studio" }).click();
  await page.getByText("Interrupted story", { exact: false }).first().click();
  await expect(page.getByText(/Further spending is blocked/)).toBeVisible();
  await page.getByRole("button", { name: "New Game · Free" }).click();
  await page.getByRole("button", { name: "Generate & play" }).click();
  await expect(page.locator(".player")).toBeVisible();
  expect(charges).toBe(0);
});

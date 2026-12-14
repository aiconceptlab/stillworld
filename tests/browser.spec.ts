import { test, expect, type Page } from "@playwright/test";
import { generate } from "../domain/campaign";
import { sample } from "../fixtures";
import { solve } from "../domain/game";
import type { Adventure } from "../domain/schema";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const spot = (p: Page, id: string) => p.locator('[data-hotspot="' + id + '"]');
const last = (p: Page) =>
  p.evaluate(() => JSON.parse(localStorage["sw:last"] || "null"));
async function begin(p: Page) {
  await button(p, "New Game").click();
  await button(p, "Generate & play").click();
  await expect(p.locator(".player")).toBeVisible();
  await expect.poll(() => last(p)).toMatch(/^run-/);
  return (await last(p)) as string;
}
async function replay(p: Page, a: Adventure) {
  const steps = solve(a).trace;
  for (const x of steps) {
    const e = a.events.find((e) => e.id === x.eventId)!;
    if (x.itemId)
      await button(p, a.items.find((it) => it.id === x.itemId)!.name).click();
    await spot(p, e.trigger.hotspotId).click();
    if (["choose", "take"].includes(e.trigger.verb))
      await button(p, e.caption).click();
  }
  await expect(p.locator(".finale")).toContainText(a.endings[0].text);
}
test("trial, keyboard, hints, reload, restart confirmation and ending", async ({
  page: p,
}) => {
  await p.goto("/");
  await button(p, "Play trial").click();
  await button(p, "Get a hint").click();
  await button(p, "More help").click();
  await expect(p.locator(".feedback")).toContainText("Warden’s journal");
  await spot(p, "source").press("Enter");
  await button(p, "Restart").click();
  await button(p, "Cancel").click();
  await p.reload();
  await button(p, "Continue").click();
  await p.getByRole("button", { name: /Journal 1\/3/ }).click();
  await expect(p.getByRole("dialog")).toContainText("desk drawer");
  await p.keyboard.press("Escape");
  await button(p, "Restart").click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Restart", exact: true })
    .click();
  await replay(p, sample("fantasy"));
  await button(p, "New Game").click();
  await expect(button(p, "Generate & play")).toBeVisible();
});
for (const [genre, display, width, height] of [
  ["fantasy", "Epic fantasy", 1440, 900],
  ["horror", "Horror", 768, 1024],
  ["comedy", "Comedy", 390, 844],
] as const) {
  test(
    genre +
      " • finish generated adventure through real visible objects at " +
      width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height });
      const errors: string[] = [],
        calls: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("/");
      await button(p, display).click();
      await button(p, "Relaxed").click();
      await button(p, "Generate & play").click();
      await expect(p.locator(".frame.reveal")).toBeVisible();
      await expect.poll(() => last(p)).toMatch(/^run-/);
      const a = generate(genre, (await last(p)).slice(4));
      await expect(p.locator(".feedback")).toContainText(a.opening);
      await expect
        .poll(() =>
          p
            .locator(".frame img")
            .evaluate((im: HTMLImageElement) => im.naturalWidth),
        )
        .toBeGreaterThan(900);
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      for (const h of a.hotspots.filter((h) => h.sceneId === a.startSceneId)) {
        const r = (await spot(p, h.id).boundingBox())!,
          frame = (await p.locator(".frame img").boundingBox())!;
        expect(
          Math.abs(r.x - frame.x - frame.width * h.region.rect[0]),
        ).toBeLessThan(2);
        expect(
          Math.abs(r.y - frame.y - frame.height * h.region.rect[1]),
        ).toBeLessThan(2);
      }
      p.on("request", (r) => {
        if (r.url().includes("/api/")) calls.push(r.url());
      });
      await replay(p, a);
      expect(calls).toEqual([]);
      expect(errors).toEqual([]);
    },
  );
}
test("successive campaigns persist different full puzzles and saves, including offline", async ({
  page: p,
  context,
}) => {
  await p.goto("/");
  const one = await begin(p),
    a = generate("fantasy", one.slice(4));
  await spot(
    p,
    a.events.find((e) => e.effects.some((f) => f.id === "mission"))!.trigger
      .hotspotId,
  ).click();
  await button(p, "Library").click();
  const two = await begin(p),
    b = generate("fantasy", two.slice(4));
  expect(one).not.toEqual(two);
  expect(a.title).not.toEqual(b.title);
  await p.reload();
  await expect(p.locator(".entry.saved")).toHaveCount(2);
  await p.locator(".entry.saved").filter({ hasText: a.title }).click();
  await expect(p.locator(".booktitle")).toHaveText(a.title);
  await expect(p.locator(".count")).toHaveText("1/3");
  await context.setOffline(true);
  await replay(p, a);
});
test("studio edits are gated by review and then locked", async ({
  page: p,
}) => {
  await p.goto("/");
  await button(p, "Creator studio").click();
  await button(p, "Generate with AI").click();
  await expect(button(p, "Generate adventure")).toBeDisabled();
  await button(p, "Check connections · No generation").click();
  await expect(
    p.getByText("Gemini key missing.", { exact: false }),
  ).toBeVisible();
  await expect(
    p.getByText("fal.ai key missing.", { exact: false }),
  ).toBeVisible();
  await button(p, "Prepared copy").click();
  await button(p, "Create local draft · $0").click();
  await button(p, "Validate").click();
  await expect(p.locator(".report")).toContainText("Review needed");
  await p.locator("summary").filter({ hasText: "Story and ending" }).click();
  await p
    .getByRole("textbox", { name: "title", exact: true })
    .fill("Reviewed edition");
  await button(p, "Redraw bounds").click();
  const frame = (await p.locator(".board").boundingBox())!;
  await p.mouse.move(
    frame.x + frame.width * 0.09,
    frame.y + frame.height * 0.625,
  );
  await p.mouse.down();
  await p.mouse.move(
    frame.x + frame.width * 0.35,
    frame.y + frame.height * 0.783,
    { steps: 5 },
  );
  await p.mouse.up();
  const a = sample("fantasy");
  for (const s of a.scenes) {
    await button(p, s.title).click();
    for (const id of s.hotspotIds) {
      await p
        .locator(".roomtabs button")
        .filter({ hasText: a.hotspots.find((h) => h.id === id)!.label })
        .click();
      await p.getByText("Visible and accurately outlined").click();
    }
  }
  await button(p, "Save changes").click();
  await expect(p.locator(".actions")).toContainText("14/14");
  await button(p, "Preview").click();
  await expect(p.locator(".booktitle")).toContainText("Reviewed edition");
  await button(p, "Editor").click();
  await button(p, "Validate").click();
  await expect(p.locator(".report")).toContainText("Ready for final review");
  await p.getByText("I reviewed the story", { exact: false }).click();
  await button(p, "Publish to local library").click();
  await expect(
    p.getByText("This version is locked", { exact: false }),
  ).toBeVisible();
  await button(p, "Open in library").click();
  await expect(p.locator(".booktitle")).toHaveText("Reviewed edition");
  const published = await last(p);
  const locked = await p.request.post(
    "/api/drafts/" + published + "/validate",
    { headers: { "X-Stillworld": "studio" }, data: { expectedVersion: 2 } },
  );
  expect(locked.status()).toBe(409);
});
test("API enforces access, idempotency, confirmation and stale revisions", async ({
  request: r,
}) => {
  const headers = { "X-Stillworld": "studio" };
  expect((await r.get("/api/studio")).status()).toBe(403);
  const data = {
    genre: "horror",
    mode: "sample",
    budgetUsd: 0,
    difficulty: "standard",
    confirm: true,
    idempotencyKey: crypto.randomUUID(),
  };
  const first = await (
    await r.post("/api/adventures", { data, headers })
  ).json();
  const again = await (
    await r.post("/api/adventures", { data, headers })
  ).json();
  expect(first.id).toBeTruthy();
  expect(first.id).toEqual(again.id);
  expect(
    (
      await r.post("/api/adventures", {
        headers,
        data: { ...data, confirm: false },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await r.post("/api/drafts/" + first.id + "/validate", {
        headers,
        data: { expectedVersion: 88 },
      })
    ).status(),
  ).toBe(409);
});
test("single-file edition supports new game, local art, play and reload without network", async ({
  page: p,
}) => {
  const calls: string[] = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) calls.push(r.url());
  });
  await p.goto(pathToFileURL(resolve("Stillworld.html")).href);
  const id = await begin(p),
    a = generate("fantasy", id.slice(4));
  await expect
    .poll(() =>
      p
        .locator(".frame img")
        .evaluate((im: HTMLImageElement) => im.naturalWidth),
    )
    .toBeGreaterThan(900);
  await p.reload();
  await button(p, "Continue").click();
  await replay(p, a);
  expect(calls).toEqual([]);
});

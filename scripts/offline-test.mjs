import { chromium, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import process from "node:process";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 3000));
  await page.waitForFunction(
    () => !!globalThis.navigator.serviceWorker.controller,
  );
  const chunks = () =>
    page.evaluate(async () => {
      const names = await globalThis.caches.keys();
      const cache = await globalThis.caches.open(
        names.find((name) => name.startsWith("mistichess-")),
      );
      return (await cache.keys())
        .map((r) => new globalThis.URL(r.url).pathname)
        .filter((path) => path.startsWith("/endless/"));
    });
  expect((await chunks()).sort()).toEqual(
    [0, 1, 2, 3].map((i) => `/endless/${i}-first.bin`),
  );
  await page.locator(".setup").getByTitle("Close").click();
  await page.getByText("Puzzles").click();
  await page.getByText("Endless", { exact: true }).click();
  await expect(page.getByLabel("Puzzle theme")).toBeVisible();
  expect(await chunks()).toHaveLength(5);
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  const installed = await page.evaluate(async () => {
    const index = await globalThis.caches.match("/voice-packs/index.json");
    return index && (await index.json()).en?.Luna;
  });
  if (installed) {
    const requests = [];
    page.on("request", (request) => {
      if (request.url().includes("/voice-packs/")) requests.push(request.url());
    });
    const picker = page.locator(".mentorPicker select");
    await picker.selectOption("Luna");
    await expect(page.getByTitle("Coach voice")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByText("Test voice", { exact: true }).click();
    await expect(page.locator(".voiceCaption")).toBeVisible();
    expect(requests).toEqual([]);
    await picker.selectOption("Misti");
  }
  for (const s of ["e2", "e4"])
    await page.locator('.board [title="' + s + '"]').click();
  await expect(page.locator(".moves button")).toHaveCount(2, {
    timeout: 15000,
  });
  await page.getByText("Get a hint", { exact: true }).click();
  await expect(page.getByText("Next hint")).toBeEnabled({ timeout: 15000 });
  await expect(page.locator(".coach")).not.toContainText("Could not analyze");
  await page.getByText("Lessons").click();
  for (const square of ["e2", "e4"])
    await page.locator('.board [title="' + square + '"]').click();
  const selected = page.locator(".course option:checked");
  await expect(selected).toHaveText("Italian Game · 1/5", { timeout: 15000 });
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await page.getByText("Lessons").click();
  await expect(selected).toHaveText("Italian Game · 1/5");
  await expect(page.getByText(/Step 2 of 5/)).toBeVisible();
  await page.getByText("Puzzles").click();
  await page.getByText("Endless", { exact: true }).click();
  await page.getByLabel("Rating range").selectOption("3");
  await expect(
    page.locator("aside strong").filter({ hasText: / · (19|2[0-6])\d\d · #/ }),
  ).toBeVisible();
  expect(await chunks()).toHaveLength(5);
  await page.locator(".daily").getByText("Play today").click();
  await expect(page.locator("aside strong")).toContainText("Daily puzzle");
  expect(await chunks()).toHaveLength(5);
  await page.getByTitle("Menu").click();
  await page.getByRole("button", { name: "Board vision" }).click();
  const trainer = page.locator(".vision");
  await trainer.getByText("Start round").click();
  const square = (
    await trainer.locator(".visionPrompt strong").innerText()
  ).slice(-2);
  await trainer.getByTitle(square, { exact: true }).click();
  await expect(trainer.getByRole("status")).toHaveText("Correct!");
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}

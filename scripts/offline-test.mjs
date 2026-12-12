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
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 3000));
  await page.waitForFunction(
    () => !!globalThis.navigator.serviceWorker.controller,
  );
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  for (const s of ["e2", "e4"])
    await page.locator('.board [title="' + s + '"]').click();
  await expect(page.locator(".moves button")).toHaveCount(2, {
    timeout: 15000,
  });
  await page.getByText("Get a hint", { exact: true }).click();
  await expect(page.getByText("Next hint")).toBeEnabled({ timeout: 15000 });
  await expect(page.locator(".coach")).not.toContainText("Could not analyze");
} finally {
  await browser.close();
}

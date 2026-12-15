import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import express from "express";
import { once } from "node:events";

test("reload upgrades a controlled page and preserves offline engine play", async ({
  page,
  context,
}, info) => {
  test.setTimeout(60000);
  const cwd = info.outputPath("site");
  for (const path of [
    "src",
    "public",
    "chess",
    "scripts",
    "index.html",
    "package.json",
    "tsconfig.json",
  ])
    cpSync(path, join(cwd, path), { recursive: true });
  function build() {
    execFileSync(
      process.execPath,
      [resolve("node_modules/vite/bin/vite.js"), "build"],
      { cwd, stdio: "pipe" },
    );
    execFileSync(process.execPath, ["scripts/offline.mjs"], { cwd });
    return readFileSync(join(cwd, "dist/index.html"), "utf8").match(
      /src="(\/assets\/index-.*?\.js)"/,
    )?.[1];
  }
  // Simulate upgrading a checkout that generated coach audio in public.
  const legacy = join(cwd, "public/voice-packs");
  mkdirSync(legacy, { recursive: true });
  appendFileSync(join(legacy, "old.bin"), "legacy audio");
  const first = build();
  expect(existsSync(join(cwd, "dist/voice-packs"))).toBe(false);
  expect(readFileSync(join(cwd, "dist/sw.js"), "utf8")).not.toContain(
    "/voice-packs/",
  );
  const app = express();
  app.get("/raven.svg", (_req, res) => res.sendStatus(404));
  app.use(express.static(join(cwd, "dist")));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw Error("No port");
    const url = "http://127.0.0.1:" + address.port;
    await page.goto(url);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const original = await page.evaluate(async () => {
      const [name] = await caches.keys();
      const cache = await caches.open(name);
      await cache.delete(
        document.querySelector<HTMLScriptElement>("script[type=module]")!.src,
      );
      return name;
    });
    appendFileSync(
      join(cwd, "src/main.tsx"),
      '\ndocument.title = "Second build";\n',
    );
    const second = build();
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);
    await page.reload();
    await expect(page).toHaveTitle("Second build");
    await expect(page.locator(".setup")).toBeVisible();
    expect(original).toBeTruthy();
    await expect
      .poll(() => page.evaluate(() => caches.keys()), { timeout: 15000 })
      .not.toContain(original);
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === "activated",
    );
    // A bad cached module must recover without touching persistent user data.
    await page.evaluate(async () => {
      localStorage.setItem("mistichess.audio.move", "custom");
      const cache = await caches.open((await caches.keys())[0]);
      const script = document.querySelector<HTMLScriptElement>(
        "script[type=module]",
      )!;
      await cache.put(script.src, new Response("missing", { status: 404 }));
    });
    await page.reload({ waitUntil: "commit" });
    await page.waitForFunction(
      () =>
        sessionStorage.getItem("mistichess:recovery") &&
        document.querySelector(".setup") &&
        navigator.serviceWorker.controller,
    );
    await expect(page).toHaveTitle("Second build");
    expect(
      await page.evaluate(() => localStorage.getItem("mistichess.audio.move")),
    ).toBe("custom");
    await context.setOffline(true);
    await page.reload();
    await expect(page).toHaveTitle("Second build");
    await page.locator(".setup").getByTitle("Close").click();
    for (const square of ["e2", "e4"])
      await page.locator('.board [title="' + square + '"]').click();
    await expect(page.locator(".moves button")).toHaveCount(2, {
      timeout: 15000,
    });
  } finally {
    server.close();
  }
});

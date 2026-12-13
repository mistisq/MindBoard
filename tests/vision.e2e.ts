import { SQUARES } from "chess.js";
import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });
test("touch rounds respect orientation, hidden labels, deadline and local records", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.clock.install();
  async function open() {
    await page.goto("/");
    await page.locator(".setup").getByTitle("Close").tap();
    await page.getByTitle("Menu").tap();
    await page.getByRole("button", { name: "Board vision" }).tap();
  }
  await open();
  const trainer = page.locator(".vision");
  await trainer.getByLabel("View from").selectOption("Black");
  await trainer.getByLabel("Show coordinates").uncheck();
  await trainer.getByText("Start round").tap();
  await expect(trainer.locator(".board small")).toHaveCount(0);
  await expect(trainer.locator(".board button").first()).toHaveAttribute(
    "aria-label",
    "h1",
  );
  const square = (
    await trainer.locator(".visionPrompt strong").innerText()
  ).slice(-2);
  await trainer.getByRole("button", { name: square, exact: true }).tap();
  await expect(trainer.locator(".visionStats")).toContainText("100%");
  await page.clock.fastForward(30100);
  await expect(trainer.getByText("Time’s up!")).toBeVisible();
  await open();
  await expect(trainer.getByText("Personal best · 1")).toBeVisible();
  await trainer.getByText("60 sec").tap();
  await expect(trainer.getByText("Personal best · 0")).toBeVisible();
  await trainer.getByLabel("Training mode").selectOption("Blindfold-lite");
  await trainer.getByText("Start round").tap();
  await expect(trainer.locator(".board span")).toHaveCount(4);
  await page.clock.fastForward(3100);
  await expect(trainer.locator(".board span")).toHaveCount(0);
  await expect(trainer.locator(".visionPrompt")).toContainText("57 sec");
  await trainer.getByTitle("Close").tap();
  await expect(trainer).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe("desktop", () => {
  test.use({ hasTouch: false, viewport: { width: 1280, height: 800 } });
  test("scores name, color and every knight move while the match stays paused", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/");
    const setup = page.locator(".setup");
    await setup.getByText("Bullet").click();
    await setup.getByText("White", { exact: true }).click();
    const trainer = page.locator(".vision");
    async function start(mode: string) {
      await page.getByTitle("Menu").click();
      await page.getByRole("button", { name: "Board vision" }).click();
      await trainer.getByLabel("Training mode").selectOption(mode);
      await trainer.getByText("Start round").click();
    }
    async function finish() {
      await expect(trainer.getByRole("status")).toHaveText("Correct!");
      await page.clock.fastForward(31000);
      await expect(trainer.getByText("Time’s up!")).toBeVisible();
      await trainer.getByTitle("Close").click();
      await expect(trainer).toHaveCount(0);
    }
    await start("Name the square");
    const name = await trainer.locator(".picked").getAttribute("title");
    if (!name) throw Error("Missing highlighted square");
    await trainer.locator(".visionAnswers").getByText(name).click();
    await finish();
    await start("Square color");
    const target = (
      await trainer.locator(".visionPrompt strong").innerText()
    ).match(/[a-h][1-8]/)?.[0];
    if (!target) throw Error("Missing color question");
    const light = await trainer
      .getByTitle(target, { exact: true })
      .evaluate((el) => el.classList.contains("light"));
    await trainer.getByText(light ? "Light" : "Dark", { exact: true }).click();
    await finish();
    await start("Piece moves");
    const origin = await trainer
      .locator(".board button:has(span)")
      .getAttribute("title");
    if (!origin) throw Error("Missing knight");
    for (const square of SQUARES) {
      const file = square.charCodeAt(0) - origin.charCodeAt(0);
      const rank = Number(square[1]) - Number(origin[1]);
      if (Math.abs(file * rank) === 2)
        await trainer.getByTitle(square, { exact: true }).click();
    }
    await trainer.getByText("Check answer").click();
    await finish();
    await expect(page.locator(".activeClock")).toBeVisible();
    await page.clock.fastForward(61000);
    await expect(page.locator(".turn")).toHaveText("Time out · 0-1");
  });
});

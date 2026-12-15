import { test, expect, type Locator, type Page } from "@playwright/test";
async function move(page: Page, a: string, b: string) {
  for (const s of [a, b])
    await page.locator('.board [title="' + s + '"]').click();
}
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.locator(".setup").getByTitle("Close").click();
});
test("plays, browses, flips, takes back and asks for progressive hints", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Get a hint" }).click();
  await expect(page.getByText("Next hint")).toBeEnabled();
  await page.getByText("Next hint").click();
  await expect(page.getByText(/Consider the/)).toBeVisible();
  await page.getByText("Next hint").click();
  await expect(page.locator(".picked")).toHaveCount(1);
  await expect(page.locator(".arrows path")).toHaveCount(1);
  await expect(page.locator(".arrows")).toHaveCSS("animation-name", "none");
  await move(page, "e2", "e5");
  await expect(page.locator(".moves button")).toHaveCount(0);
  await move(page, "e2", "e4");
  await expect(page.locator(".moves button")).toHaveCount(2);
  await page.getByTitle("Previous").click();
  await expect(page.locator(".activeMove")).toHaveText("e4");
  await page.getByTitle("End", { exact: true }).click();
  await page.getByTitle("Flip board").click();
  await expect(page.locator(".board button").first()).toHaveAttribute(
    "title",
    "h1",
  );
  await page.getByTitle("Take back").click();
  await expect(page.getByText("Moves will appear here")).toBeVisible();
});
test("retries a fork and practices opening replies on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByText("Puzzles").click();
  await move(page, "e4", "d6");
  await expect(page.getByText(/misses/)).toBeVisible();
  await expect(page.locator('[title="d6"].wrong .badge svg')).toBeVisible();
  await move(page, "e4", "f6");
  await expect(page.getByText(/Step 2/)).toBeVisible();
  await move(page, "f6", "h7");
  await expect(page.getByText(/Well played/)).toBeVisible();
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Adventure/ }).click();
  await move(page, "e2", "e4");
  await expect(page.getByText(/Step 2/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
test("imports mate and selects a turning point", async ({ page }) => {
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. f3 e5 2. g4 Qh4# 0-1");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.locator(".check")).toHaveCount(1);
  await page.getByText("Review game").click();
  await page
    .locator(".point")
    .filter({ hasText: /g4 · Blunder/ })
    .click();
  await expect(page.getByText(/Accuracy · White/)).toBeVisible();
  await page.locator(".analysis button").nth(1).click();
  await expect(page.locator(".turn")).toHaveText("Best line");
  await page.getByText("Reset", { exact: true }).click();
  await expect(page.locator('[title="g2"] span')).toHaveCount(1);
});
test("exports the full game after a live move from an imported position", async ({
  page,
}) => {
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. e4 a6 2. e5 d5 *");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await move(page, "e5", "d6");
  await page.getByTitle("Import / Export").click();
  await page.getByText("Export PGN").click();
  await expect(page.getByLabel("PGN or FEN")).toHaveValue(
    /1\. e4 a6 2\. e5 d5 3\. exd6/,
  );
});
test("rejects fabricated moves before analysis", async ({ request }) => {
  const res = await request.post("/api/chess", {
    data: {
      action: "coach",
      game: { start: "4k3/8/8/8/8/8/8/4K3 w - - 0 1", moves: ["Qh4#"] },
    },
  });
  expect(res.status()).toBe(400);
});
test("chooses black, changes difficulty, exports and plays a promotion", async ({
  page,
}) => {
  await page.getByText("New game").click();
  await page.getByRole("dialog").getByLabel("Difficulty").selectOption("0");
  await page.getByRole("button", { name: "Black", exact: true }).click();
  await expect(page.locator(".moves button")).toHaveCount(1);
  await expect(page.locator(".meter")).not.toHaveAttribute("aria-label", /…/);
  await expect(page.locator(".raven")).toHaveAttribute("data-mood", "calm");
  await expect(page.locator(".board .badge")).toHaveCount(1);
  await expect(page.locator(".learnerGrade")).toHaveCount(0);
  await page.getByTitle("Import / Export").click();
  await page.getByText("Export PGN").click();
  await expect(page.getByLabel("PGN or FEN")).toHaveValue(/1\./);
  await page.getByText("Export FEN").click();
  await expect(page.getByLabel("PGN or FEN")).toHaveValue(/ b /);
  await page.getByTitle("Close").click();
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Mastery/ }).click();
  await expect(page.locator('optgroup[label="Endgame drills"]')).toContainText(
    "Pawn endgame",
  );
  await page.getByLabel("Exercise").selectOption("6");
  await move(page, "c7", "c8");
  await page.getByRole("button", { name: "queen", exact: true }).click();
  await expect(page.getByText(/Step 2/)).toBeVisible();
});
test("plays and gives hints when a static host rejects API posts", async ({
  page,
}) => {
  await page.route("**/api/chess", (route) => route.fulfill({ status: 405 }));
  await move(page, "e2", "e4");
  await expect(page.locator(".moves button")).toHaveCount(2);
  await page.getByRole("button", { name: "Get a hint" }).click();
  await expect(page.getByText("Next hint")).toBeEnabled();
});
test("pauses for a blunder and restores the position on retry", async ({
  page,
}) => {
  await expect(page.getByPlaceholder("Ask your coach…")).toHaveCount(0);
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. f3 e5 *");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await move(page, "g2", "g4");
  await expect(page.locator(".board .badge.Blunder")).toBeVisible();
  await expect(page.locator(".coach")).toContainText(
    "Your opponent can force checkmate.",
  );
  await expect(page.locator(".moves .badge.Blunder")).toBeVisible();
  const raven = page.locator(".raven[data-mood=shocked]");
  await expect(raven).toHaveCSS("background-image", /raven-moves.jpg/);
  await expect(raven).toHaveCSS("background-position", "0% 0%");
  await expect(page.locator(".arrows path")).toHaveCount(1);
  await page.getByText("Retry move").click();
  await expect(page.locator(".moves button")).toHaveCount(2);
  await expect(page.locator('[title="g2"] span')).toHaveCount(1);
});
test("accepts a second forced mating line", async ({ page }) => {
  await page.getByText("Puzzles").click();
  await page.getByLabel("Exercise").selectOption("8");
  await move(page, "f6", "g6");
  await expect(page.getByText(/Step 2/)).toBeVisible();
  await move(page, "a1", "a8");
  await expect(page.getByText(/Well played/)).toBeVisible();
});

test("switches languages without losing play and remembers the choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await move(page, "e2", "e4");
  await expect(page.locator(".moves button")).toHaveCount(2);
  await page.getByTitle("Settings").click();
  await page.getByLabel("Language").selectOption("es");
  await page.getByTitle("Cerrar").click();
  await expect(page.locator(".turn")).toHaveText("Tu turno");
  await expect(page.locator(".moves button").first()).toHaveText("e4");
  await page.reload();
  await page.locator(".setup").getByRole("button").first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.getByText("Lecciones").click();
  await page.getByRole("button", { name: /Aventura/ }).click();
  await expect(page.getByText(/Ocupa el centro/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.getByTitle("Ajustes").click();
  await page.getByLabel("Idioma").selectOption("fr");
  await page.getByTitle("Fermer").click();
  await expect(page.getByText(/Occupez le centre/)).toBeVisible();
  await expect(page.getByRole("button", { name: "e2 pion" })).toBeVisible();
  await page.getByText("Indice", { exact: true }).click();
  await expect(page.getByText(/Comment renforcer/)).toBeVisible();
  await page.getByText("Indice suivant").click();
  await expect(page.getByText(/Pensez à cette pièce pion en e2/)).toBeVisible();
});

test("animates both castling pieces, honors reduced motion and mute", async ({
  page,
}) => {
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      this.setAttribute("data-slide", "yes");
      return animate.apply(this, args);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      document.body.dataset.notes = String(
        Number(document.body.dataset.notes ?? 0) + 1,
      );
      start.apply(this, args);
    };
  });
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("4k3/8/8/8/8/8/8/4K2R w K - 0 1");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await move(page, "e1", "g1");
  await expect(
    page.locator('[title="g1"] [data-slide], [title="f1"] [data-slide]'),
  ).toHaveCount(2);
  await expect(page.locator(".moves button")).toHaveCount(2);
  await expect(page.locator("body")).toHaveAttribute("data-notes", "3");
  await page.getByTitle("Mute").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByTitle("Take back").click();
  await move(page, "e1", "g1");
  await expect(page.locator(".moves button")).toHaveCount(2);
  await expect(page.locator(".board [data-slide]")).toHaveCount(0);
  await expect(page.locator("body")).toHaveAttribute("data-notes", "3");
});

test("MistiChess preserves the previous language and uses recorded capture sounds", async ({
  page,
}) => {
  await page.evaluate(() => {
    localStorage.removeItem("mistichess.language");
    localStorage.setItem("mindboard.language", "es");
  });
  await page.reload();
  await page.locator(".setup").getByRole("button").first().click();
  await expect(page).toHaveTitle(/MistiChess/);
  await expect(page.locator(".brand")).toHaveText("MistiChess");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("mistichess.language")),
    )
    .toBe("es");
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration === 1.5 && args[2] === 0.25) {
        const offset = args[1] ?? 0;
        if (offset < 0.5) document.body.dataset.light = "yes";
        if (offset >= 1) document.body.dataset.firm = "yes";
      }
      start.apply(this, args);
    };
  });
  await page.getByTitle("Importar / Exportar").click();
  await page.getByLabel("PGN o FEN").fill("1. e4 d5 *");
  await page.getByRole("button", { name: "Importar", exact: true }).click();
  await move(page, "e4", "d5");
  await expect(page.locator("body")).toHaveAttribute("data-light", "yes");
  await expect(page.locator("body")).toHaveAttribute("data-firm", "yes");
});

test("drags pieces and clears incorrect lesson feedback on retry", async ({
  page,
}) => {
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Adventure/ }).click();
  await page
    .locator('[title="d2"] span')
    .dragTo(page.getByTitle("d4", { exact: true }));
  await expect(page.locator('[title="d4"].wrong')).toBeVisible();
  await expect(page.locator('[title="d2"] span')).toHaveCount(1);
  await expect(page.locator(".coach .miss")).toContainText("d4");
  await page.getByTitle("Flip board").click();
  await page
    .locator('[title="e2"] span')
    .dragTo(page.getByTitle("e4", { exact: true }));
  await expect(page.getByText(/Step 2/)).toBeVisible();
  await expect(page.locator(".wrong")).toHaveCount(0);
  await expect(page.locator(".moves button")).toHaveCount(2);
});

test("retries a rejected promotion with piece icons and finishes the fork", async ({
  page,
}) => {
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Mastery/ }).click();
  await page.getByLabel("Exercise").selectOption("12");
  await move(page, "c7", "c8");
  await expect(page.locator(".choices button svg")).toHaveCount(4);
  await expect(page.locator(".choices")).toHaveText("");
  await page.getByRole("button", { name: "queen", exact: true }).click();
  await expect(page.locator('[title="c8"].wrong')).toBeVisible();
  await move(page, "c7", "c8");
  await page.getByRole("button", { name: "knight", exact: true }).click();
  await expect(page.getByText(/Step 2/)).toBeVisible();
  await move(page, "c8", "a7");
  await expect(page.getByText(/Well played/)).toBeVisible();
});

test("menu changes pieces across reloads and promotion on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByTitle("Menu").click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await menu.getByRole("button", { name: "Ivory" }).click();
  await expect(page.locator('.board span svg[fill="#fff6dc"]')).toHaveCount(16);
  await menu.getByRole("button", { name: "Lagoon" }).click();
  await expect(menu.getByRole("button", { name: "Lagoon" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await menu.getByText("Flip board").click();
  await expect(page.locator(".board > button").first()).toHaveAttribute(
    "title",
    "h1",
  );
  await page.reload();
  await page.locator(".setup").getByRole("button").first().click();
  await expect(page.locator('.board span svg[fill="#14647a"]')).toHaveCount(16);
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Mastery/ }).click();
  await page.getByLabel("Exercise").selectOption("12");
  await move(page, "c7", "c8");
  await expect(page.locator('.choices svg[fill="#cefff4"]')).toHaveCount(4);
});

test("shows a clicked practice move before verification and restores a rejected attempt", async ({
  page,
}) => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/stockfish/*.js", async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.getByText("Lessons").click();
    await page.getByRole("button", { name: /Adventure/ }).click();
    await move(page, "d2", "d4");
    await expect(page.locator('[title="d4"] span')).toBeVisible();
    await expect(page.locator(".moves button")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.locator('[title="d4"].wrong')).toBeVisible();
  await expect(page.locator('[title="d2"] span')).toBeVisible();
});

test("welcomes players, previews styles and remembers preferences", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.reload();
  const setup = page.locator(".setup");
  await expect(setup.getByLabel("Board style").locator("option")).toHaveCount(
    31,
  );
  await expect(setup.getByLabel("Piece style").locator("option")).toHaveCount(
    26,
  );
  await setup.getByLabel("Board style").selectOption("Marine");
  await setup.getByLabel("Piece style").selectOption("Jade");
  await setup.getByLabel("Language").selectOption("de");
  await setup.getByLabel("Sprache").selectOption("pt");
  await setup.getByText("Brancas", { exact: true }).click();
  await expect(page.locator(".board .dark").first()).toHaveCSS(
    "background-color",
    "rgb(83, 130, 161)",
  );
  await expect(page.locator(".turn")).toHaveText("Sua vez");
  await page.reload();
  await expect(setup.getByLabel("Tabuleiro")).toHaveValue("Marine");
  await expect(setup.getByLabel("Estilo das peças")).toHaveValue("Jade");
  expect(await setup.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});

test("bullet flags a player, locks the board and resets for blitz", async ({
  page,
}) => {
  await page.clock.install();
  await page.getByText("New game").click();
  const setup = page.locator(".setup");
  await setup.getByText("Bullet").click();
  await setup.getByText("White", { exact: true }).click();
  await expect(page.locator("time")).toHaveCount(2);
  await page.clock.fastForward(61000);
  await expect(page.locator(".turn")).toHaveText("Time out · 0-1");
  await myGames(page);
  await expect(page.locator(".savedGame")).toContainText("Bullet");
  await expect(page.locator(".savedGame")).toContainText("0-1");
  await page.locator(".veil").getByTitle("Close").click();
  await move(page, "e2", "e4");
  await expect(page.locator(".moves button")).toHaveCount(0);
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("New game").click();
  await setup.getByText("Blitz").click();
  await setup.getByText("Black", { exact: true }).click();
  await expect(page.locator(".moves button")).toHaveCount(1);
  await expect(page.locator(".activeClock")).toHaveText(/^(5:00|4:5\d)$/);
});

test("menu scrolls independently and describes all move badges", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.getByTitle("Menu").click();
  const menu = page.locator(".gameMenu");
  expect(
    await menu.evaluate((el) => innerWidth - el.getBoundingClientRect().right),
  ).toBeLessThanOrEqual(13);
  await expect(
    menu.getByRole("button", { name: /^(Board vision|Themes)$/ }),
  ).toHaveCount(0);
  await menu.getByText("Icon guide").click();
  await expect(menu.locator(".guide .badge")).toHaveCount(7);
  await expect(menu.locator(".guide")).toContainText("serious error");
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  await menu.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await page.mouse.move(180, 360);
  await page.mouse.wheel(0, 900);
  await expect(menu.getByText("Back to board")).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
});

test("offers 25 languages and keeps exercises accessible on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.reload();
  const languages = page.locator(".setupBar select");
  await expect(languages.locator("option")).toHaveCount(25);
  for (const code of await languages
    .locator("option")
    .evaluateAll((options) => options.map((o) => o.getAttribute("value")!))) {
    await languages.selectOption(code);
    await expect(page.locator("html")).toHaveAttribute("lang", code);
    expect(
      await page
        .locator(".setup")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      code,
    ).toBe(true);
  }
  await languages.selectOption("ru");
  await page.reload();
  await page.getByRole("button", { name: "Белые", exact: true }).click();
  await page.getByText("Задачи", { exact: true }).click();
  await expect(page.locator(".course option")).toHaveCount(42);
  await expect(
    page.getByText(/Одновременно дайте шах и нападите на ферзя/),
  ).toBeVisible();
  await expect(page.getByText("Следующая задача")).toBeVisible();
  await expect(page.getByText("Объяснить позицию")).toBeVisible();
  await page.getByTitle("Настройки").click();
  await expect(page.getByText("Сбросить кеш приложения")).toBeVisible();
  await page.getByTitle("Закрыть").click();
  await page.getByText("Уроки", { exact: true }).click();
  await page.getByRole("button", { name: /Приключение/ }).click();
  await expect(page.locator(".course option")).toHaveCount(30);
});

test("previews saved custom audio, rejects bad files and restores stock", async ({
  page,
}) => {
  await page.getByTitle("Settings").click();
  await page.getByText("Custom sounds").click();
  const field = page.locator(".sounds input");
  await field.setInputFiles({
    name: "bad.wav",
    mimeType: "audio/wav",
    buffer: Buffer.from("not audio"),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (args[2] === 1.5) document.body.dataset.custom = "yes";
      start.apply(this, args);
    };
  });
  await field.setInputFiles("src/pieces.wav");
  await expect(page.locator("body")).toHaveAttribute("data-custom", "yes");
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await page.getByTitle("Settings").click();
  await page.getByText("Custom sounds").click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.locator(".sounds label")).toContainText("Stock");
});

test("pins and arrows follow the board without moving pieces", async ({
  page,
}) => {
  const square = (s: string) => page.locator(`.board button[title="${s}"]`);
  const pin = page.locator('[data-pin="e2"]');
  const arrow = page.locator('[data-arrow="e2e4"]');
  await square("e2").click({ button: "right" });
  await expect(pin).toHaveAttribute("transform", "translate(4.5 6.5)");
  await square("e2").hover();
  await page.mouse.down({ button: "right" });
  await square("e4").hover();
  await expect(arrow).toHaveCSS("opacity", "0.75");
  await page.mouse.up({ button: "right" });
  await expect(arrow).toHaveCSS("stroke", "none");
  await expect(arrow).toHaveCSS("opacity", "0.75");
  const overlays = page.locator(".notes, .arrows");
  expect(
    await overlays.evaluateAll(
      (layers) =>
        layers.flatMap((layer) =>
          [layer, ...layer.querySelectorAll("*")].filter((node) => {
            const style = getComputedStyle(node);
            return (
              style.animationName !== "none" ||
              style.transitionDuration !== "0s"
            );
          }),
        ).length,
    ),
  ).toBe(0);

  // Enable hit testing briefly to check the actual paint order at the pawn.
  const style = await page.addStyleTag({
    content: ".notes, .arrows { pointer-events: all }",
  });
  const order = await square("e2").evaluate((cell) => {
    const { x, y, width, height } = cell.getBoundingClientRect();
    return document
      .elementsFromPoint(x + width / 2, y + height / 2)
      .filter((node) =>
        node.matches(".movable, .notes, .arrows, .board > button"),
      )
      .map((node) => (node === cell ? "square" : node.getAttribute("class")));
  });
  await style.evaluate((node) => node.parentNode?.removeChild(node));
  expect(order).toEqual(["movable", "notes", "arrows", "square"]);
  await page.getByTitle("Flip board").click();
  await expect(pin).toHaveAttribute("transform", "translate(3.5 1.5)");
  await expect(arrow).toHaveAttribute("transform", /translate\(3.5 1.5\)/);
  await square("e2").click({ button: "right" });
  await expect(pin).toHaveCount(0);
  await page.getByTitle("Clear markings").click();
  await expect(arrow).toHaveCount(0);
  await page.getByRole("button", { name: "Draw arrows", exact: true }).click();
  await square("e2").dragTo(square("e4"));
  await expect(arrow).toHaveCount(1);
  await square("e2").click();
  await expect(pin).toHaveCount(1);
  await expect(page.locator(".moves button")).toHaveCount(0);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await move(page, "e2", "e4");
  await expect(arrow).toHaveCount(0);
  await expect(pin).toHaveCount(0);
});

test.describe("touch annotations", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } });
  test("marks pieces on touch and preserves the coach hint", async ({
    page,
  }) => {
    await page.getByText("Get a hint", { exact: true }).click();
    await page.getByText("Next hint").click();
    await page.getByText("Next hint").click();
    await expect(page.locator(".arrows path")).toHaveCount(1);
    await page.getByRole("button", { name: "Draw arrows", exact: true }).tap();
    await page.locator('.board [title="b1"]').tap();
    await expect(page.locator('[data-pin="b1"]')).toHaveCount(1);
    await page.getByTitle("Clear markings").tap();
    await expect(page.locator(".arrows path")).toHaveCount(1);
  });
});

test("keeps only learner feedback after a reply and clears it on history navigation", async ({
  page,
}) => {
  await move(page, "e2", "e4");
  await expect(page.locator(".moves button")).toHaveCount(2, {
    timeout: 15000,
  });
  await expect(page.locator(".meter")).not.toHaveAttribute("aria-label", /…/);
  await expect(page.locator(".learnerGrade")).toContainText("e4 ·");
  await expect(page.locator(".board .badge")).toHaveCount(1);
  await expect(page.locator(".moves .badge")).toHaveCount(2);
  await page.getByTitle("Previous").click();
  await expect(page.locator(".meter")).not.toHaveAttribute("aria-label", /…/);
  await expect(page.locator(".learnerGrade")).toHaveCount(0);
  await expect(page.locator(".raven")).toHaveAttribute("data-mood", "calm");
  await page.getByTitle("End", { exact: true }).click();
  await page.getByTitle("Take back").click();
  await expect(page.locator(".raven")).toHaveAttribute("data-mood", "calm");
});

test("toggles colored knight annotations and clears on selection", async ({
  page,
}) => {
  const draw = async () => {
    await page.locator('.board [title="g1"]').hover();
    await page.mouse.down({ button: "right" });
    await page.locator('.board [title="f3"]').hover();
    await page.mouse.up({ button: "right" });
  };
  await page.keyboard.down("Alt");
  await draw();
  await page.keyboard.up("Alt");
  const arrow = page.locator('[data-arrow="g1f3"]');
  await expect(arrow).toHaveAttribute("fill", "#d84332");
  await expect(arrow).toHaveAttribute("d", /V2/);
  await draw();
  await expect(arrow).toHaveCount(0);
  await draw();
  await page.locator('.board [title="e2"]').click();
  await expect(arrow).toHaveCount(0);
});
test.describe("long press", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 810 } });
  test("transfers a piece touch to the overlay without playing", async ({
    page,
  }) => {
    const session = await page.context().newCDPSession(page);
    async function center(square: string) {
      const box = await page
        .locator('.board [title="' + square + '"]')
        .boundingBox();
      if (!box) throw Error("Missing square");
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }
    const from = await center("b1"),
      to = await center("c3");
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [from],
    });
    await expect(page.locator('[data-pin="b1"]')).toBeVisible();
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [to],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.locator('[data-arrow="b1c3"]')).toHaveCount(1);
    await expect(page.locator(".moves button,.picked")).toHaveCount(0);
    await page.locator('.board [title="b1"]').tap();
    await expect(page.locator(".picked")).toHaveCount(1);
  });
});

test("samples frame time only while enabled", async ({ page }) => {
  async function toggle() {
    await page.getByTitle("Menu").click();
    await page
      .locator(".gameMenu")
      .getByText("Settings", { exact: true })
      .click();
    await page.getByLabel("FPS · ms").click();
    await page.getByTitle("Close").click();
  }
  await toggle();
  await expect(page.locator(".fps")).toHaveText(/\d+ FPS · \d+\.\d ms/);
  await toggle();
  await expect(page.locator(".fps")).toHaveCount(0);
});

test("keeps draft questions private during local position explanations", async ({
  page,
}) => {
  await page.route("**/api/status", (route) =>
    route.fulfill({ json: { configured: true } }),
  );
  const questions: string[] = [];
  await page.route("**/api/chess", (route) => {
    questions.push(route.request().postDataJSON().question);
    return route.fulfill({ json: { text: "Test answer" } });
  });
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  const input = page.getByPlaceholder("Ask your coach…");
  await input.fill("Which pawn?");
  await page.getByText("Explain position").click();
  await expect(page.locator(".analysis strong")).toContainText("Top moves", {
    timeout: 15000,
  });
  expect(questions).toEqual([]);
  await expect(input).toHaveValue("Which pawn?");
  await page.getByTitle("Send question").click();
  await expect(page.getByText("Test answer")).toBeVisible({ timeout: 15000 });
  expect(questions).toEqual(["Which pawn?"]);
});

async function myGames(page: Page) {
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("My games").click();
}

test("saves a played mate, reopens graded Review across reloads and keeps Export", async ({
  page,
}) => {
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. f3 e5 2. g4 *");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await move(page, "d8", "h4");
  await expect(page.locator(".coach .raven")).toHaveAttribute(
    "data-mood",
    "win",
  );
  await expect(page.getByText("Review game")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const path = "/src/archive.ts";
          const archive: typeof import("../src/archive") = await import(path);
          return (await archive.listGames())[0]?.grades.map((g) => g.san);
        }),
      { timeout: 15000 },
    )
    .toEqual(["f3", "e5", "g4", "Qh4#"]);
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. d4 d5 *");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await myGames(page);
  const row = page.locator(".savedGame");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("0-1");
  await expect(row).toContainText("Black · Intermediate · 900 · Unlimited");
  await row.click();
  await expect(page.locator(".point")).toHaveCount(4);
  await page.getByTitle("Import / Export").click();
  await page.getByText("Export PGN").click();
  await expect(page.getByLabel("PGN or FEN")).toHaveValue(
    /1\. f3 e5 2\. g4 Qh4# 0-1/,
  );
  await page.locator(".veil").getByTitle("Close").click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".moves button")).toHaveText(["d4", "d5"]);
  await myGames(page);
  await page.getByText("Clear all").click();
  await page.getByText("Cancel").click();
  await expect(row).toHaveCount(1);
  await page.getByText("Clear all").click();
  await page.getByText("Clear all").click();
  await expect(page.getByText("No finished games yet.")).toBeVisible();
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await myGames(page);
  await expect(page.getByText("No finished games yet.")).toBeVisible();
});

test("evicts the oldest game and ignores grades after clearing", async ({
  page,
}) => {
  const result = await page.evaluate(async () => {
    const path = "/src/archive.ts";
    const {
      saveGame,
      listGames,
      clearGames,
      saveGrades,
      gameLimit,
    }: typeof import("../src/archive") = await import(path);
    const gamePath = "/chess/game.ts";
    const { initial }: typeof import("../chess/game") = await import(gamePath);
    let id: IDBValidKey = 0;
    for (let i = 0; i <= gameLimit; i++)
      id = await saveGame(
        { ...initial, result: "0-1" },
        { color: "w", minutes: 1, level: 1 },
        8,
      );
    const games = await listGames();
    await clearGames();
    await saveGrades(id, 8, []);
    return [
      games.length,
      games[0].id,
      games.at(-1)?.id,
      (await listGames()).length,
    ];
  });
  expect(result).toEqual([100, 101, 2, 0]);
});

test("blocked IndexedDB leaves Export available", async ({ page }) => {
  await page.evaluate(() =>
    Object.defineProperty(window, "indexedDB", { value: undefined }),
  );
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. e4 1-0");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Game storage unavailable.");
  await page.getByTitle("Import / Export").click();
  await page.getByText("Export PGN").click();
  await expect(page.getByLabel("PGN or FEN")).toHaveValue(/1\. e4 1-0/);
});

test("experimental profile links a learner blunder to the saved turning point", async ({
  page,
}) => {
  await page.getByTitle("Menu").click();
  await expect(page.getByText("My profile", { exact: true })).toHaveCount(0);
  await page.locator(".gameMenu").getByText("Settings").click();
  await page.getByLabel(/Experimental/).check();
  await page.locator(".veil").getByTitle("Close").click();
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. f3 e5 *");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await move(page, "g2", "g4");
  await page.getByText("Play on", { exact: true }).click();
  await expect(page.locator(".coach .raven")).toHaveAttribute(
    "data-mood",
    "loss",
  );
  await expect(page.getByText("Review game")).toBeVisible();
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("My profile").click();
  await expect(page.locator(".causeRow")).toHaveText([/Ignored reply\s*1/], {
    timeout: 15000,
  });
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await page.setViewportSize({ width: 375, height: 720 });
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("My profile").click();
  await page.getByText("This month").click();
  await expect(page.locator(".profile")).toContainText("Blunders 1");
  expect(
    await page
      .locator(".profile")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.getByText("View turning point").click();
  await expect(page.locator(".point.activeMove")).toContainText("g4");
  await expect(page.locator(".point.activeMove .insight")).toHaveText(
    "Ignored reply",
  );
});

async function explainMoves(page: Page) {
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("Settings").click();
  await page.getByLabel(/Explain your move/).check();
  await page.locator(".veil").getByTitle("Close").click();
}

test("requires a fresh plan per learner move, even without coach feedback", async ({
  page,
}) => {
  await explainMoves(page);
  await page.getByLabel("Coach Feedback").uncheck();
  await move(page, "g1", "f3");
  await expect(page.locator(".moves button")).toHaveCount(0);
  const picker = page.locator(".intentPicker");
  await expect(picker.locator("button")).toHaveCount(7);
  await picker.getByText("Development").click();
  await move(page, "g1", "f3");
  await expect(page.locator(".moves button")).toHaveCount(2);
  await expect(page.locator(".intentResult")).toContainText(
    "Match · Development",
  );
  await expect(picker.locator("[aria-pressed=true]")).toHaveCount(0);
  await page.getByTitle("Take back").click();
  await expect(page.locator(".intentResult")).toHaveCount(0);
  await page.getByText("Puzzles", { exact: true }).click();
  await expect(picker).toHaveCount(0);
  await page.getByText("Play", { exact: true }).click();
  await page.getByText("New game").click();
  await page.locator(".setup").getByText("Blitz").click();
  await page.locator(".setup").getByText("White", { exact: true }).click();
  await expect(picker).toHaveCount(0);
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("Settings").click();
  await expect(page.getByLabel(/Explain your move/)).toBeDisabled();
  await page.locator(".veil").getByTitle("Close").click();
  await move(page, "e2", "e4");
  await expect(page.locator(".moves button")).toHaveCount(2);
});

test("archives only the student's intent and shows the match rate after reload", async ({
  page,
}) => {
  await explainMoves(page);
  await page.getByTitle("Import / Export").click();
  await page.getByLabel("PGN or FEN").fill("1. f3 e5 2. g4 *");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.locator(".intentPicker").getByText("Development").click();
  await move(page, "d8", "h4");
  await expect(page.locator(".coach .raven")).toHaveAttribute(
    "data-mood",
    "win",
  );
  await expect(page.locator(".intentResult")).toContainText(
    "Different idea · Development → Attack",
  );
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("My profile").click();
  await expect(page.locator(".intentStats")).toContainText("0/1 (0%)", {
    timeout: 15000,
  });
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await page.getByTitle("Menu").click();
  await page.locator(".gameMenu").getByText("My profile").click();
  await page.getByText("This month").click();
  await expect(page.locator(".intentStats")).toContainText("0/1 (0%)");
});

test("unlocks the twin at 30 games, plays from history, then uses Stockfish", async ({
  page,
}) => {
  await page.getByText("New game").click();
  const setup = page.locator(".setup");
  const difficulty = setup.getByLabel("Difficulty");
  await expect(setup.locator(".twinStatus")).toContainText(
    "30 more games needed",
  );
  async function seed(count: number) {
    await page.evaluate(async (count) => {
      const path = "/src/archive.ts";
      const { saveGame }: typeof import("../src/archive") = await import(path);
      const gamePath = "/chess/game.ts";
      const { initial }: typeof import("../chess/game") = await import(
        gamePath
      );
      for (let i = 0; i < count; i++)
        await saveGame(
          { ...initial, moves: ["a3", "a6"], result: "1/2-1/2" },
          { color: "w", minutes: 0, level: 2 },
          8,
        );
    }, count);
  }
  await seed(29);
  await expect(setup.locator(".twinStatus")).toContainText(
    "1 more game needed",
  );
  await expect(difficulty.locator('[value="5"]')).toBeDisabled();
  await seed(1);
  await expect(setup.locator(".twinStatus")).toContainText("≈1400");
  await difficulty.selectOption("5");
  await setup.getByRole("button", { name: "Black", exact: true }).click();
  await expect(page.locator(".moves button").first()).toHaveText("a3");
  await move(page, "e7", "e5");
  await expect(page.locator(".moves button")).toHaveCount(3, {
    timeout: 10000,
  });
  await page.evaluate(async () => {
    const path = "/src/archive.ts";
    const { clearGames }: typeof import("../src/archive") = await import(path);
    await clearGames();
  });
  await expect(page.locator(".player select").first()).toHaveValue("1");
});

test("resumes a lesson and completes it only after five distinct tasks", async ({
  page,
}) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const selected = page.locator(".course option:checked");
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Adventure/ }).click();
  await expect(selected).toHaveText("Italian Game · 0/5");
  await move(page, "e2", "e4");
  await expect(selected).toHaveText("Italian Game · 1/5");
  await expect(page.locator(".coach .raven")).toHaveAttribute(
    "data-mood",
    "book",
  );
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Adventure/ }).click();
  await expect(page.getByText(/Step 2 of 5/)).toBeVisible();
  await move(page, "g1", "f3");
  await expect(selected).toHaveText("Italian Game · 2/5");
  await move(page, "f1", "c4");
  await page.getByText("Next task").click();
  await move(page, "c2", "c3");
  await expect(selected).toHaveText("Italian Game · 4/5");
  await page.getByText("Next task").click();
  await move(page, "d2", "d4");
  await expect(selected).toHaveText("Italian Game · 5/5 ✓");
  await page.getByText("Next lesson").click();
  await expect(selected).toHaveText("Queen’s Gambit · 0/5");
  await page.getByRole("button", { name: /Mastery/ }).click();
  await page.getByLabel("Exercise").selectOption("11");
  await move(page, "e5", "d6");
  await expect(selected).toHaveText("En passant · 1/5");
  await expect(page.getByText("Available tasks · 1/5")).toBeVisible();
  expect(errors).toEqual([]);
});

test("filters Endless puzzles, keeps hints and returns to classic", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.getByText("Puzzles", { exact: true }).click();
  await page.getByText("Endless", { exact: true }).click();
  await page.getByLabel("Puzzle theme").selectOption("0");
  await page.getByLabel("Rating range").selectOption("0");
  const title = page
    .locator("aside strong")
    .filter({ hasText: /Fork · (?:[4-9]\d\d|10\d\d) · #/ });
  await expect(title).toBeVisible();
  const first = await title.innerText();
  await page.getByText("Get a hint", { exact: true }).click();
  await expect(page.getByText("Next hint")).toBeEnabled();
  await page.getByText("Next puzzle").click();
  await expect(title).not.toHaveText(first);
  await page.getByText("Classic", { exact: true }).click();
  await expect(page.locator(".course option")).toHaveCount(42);
  expect(errors).toEqual([]);
});

test("solves today's daily puzzle, replays a past day and keeps the streak on reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.clock.setFixedTime(new Date(2026, 11, 12, 12));
  const card = page.locator(".daily");
  await card.getByText("Play today").click();
  await expect(page.locator("aside strong")).toContainText("#00A9Q");
  await move(page, "e4", "f2");
  await expect(card).toContainText("Solved today");
  await card.getByText("Calendar").click();
  await card.getByRole("button", { name: "December 5, 2026" }).click();
  await expect(page.locator("aside strong")).toContainText("#007HB");
  await move(page, "e8", "e1");
  await expect(card.locator(".solved")).toHaveCount(2);
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await expect(card).toContainText("Streak 1 · Best streak 1");
  await card.getByText("Calendar").click();
  await expect(card.locator(".solved")).toHaveCount(2);
  await expect(
    card.getByRole("button", { name: "December 13, 2026" }),
  ).toBeDisabled();
  await page.clock.setFixedTime(new Date(2026, 11, 13));
  await expect(card.getByText("Play today")).toBeVisible();
  await expect(card).toContainText("Streak 1");
  expect(errors).toEqual([]);
});

test("matches bot art to ratings and shows one raven coach", async ({
  page,
}) => {
  for (const [level, piece] of [
    "pawn",
    "knight",
    "bishop",
    "rook",
    "queen",
  ].entries()) {
    await page
      .getByLabel("Difficulty", { exact: true })
      .selectOption(String(level));
    await expect(page.locator(".avatar .botIcon")).toHaveAttribute(
      "data-piece",
      piece,
    );
    await expect(page.locator(".player .level")).toContainText(
      String(400 + 500 * level),
    );
  }
  await expect(page.locator(".mentorPicker")).toHaveCount(0);
  await expect(page.locator(".coach .raven")).toHaveCount(1);
});

test("keeps game grades out of practice and the raven silent", async ({
  page,
}) => {
  const clips: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/voice-packs/")) clips.push(req.url());
  });
  await page.reload();
  await page.locator(".setup nav").getByText("Puzzles").click();
  await expect(page.locator(".course")).toBeVisible();
  await expect(page.locator(".mentorPicker")).toHaveCount(0);
  await expect(page.locator(".coach .raven")).toHaveCount(1);
  await expect(page.getByTitle("Coach voice")).toHaveCount(0);
  await move(page, "e4", "f6");
  await expect(page.getByText(/Step 2/)).toBeVisible();
  await expect(page.locator(".moves .badge,.board .badge")).toHaveCount(0);
  await page.getByText("Lessons").click();
  await page.getByRole("button", { name: /Adventure/ }).click();
  await move(page, "e2", "e4");
  await expect(page.getByText(/Step 2/)).toBeVisible();
  await expect(page.locator(".moves .badge,.board .badge")).toHaveCount(0);
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  expect(clips).toEqual([]);
});

for (const type of ["Bullet", "Blitz", "Rapid", "Unlimited"]) {
  test(
    "retains grades through history navigation in " + type,
    async ({ page }) => {
      await page.getByText("New game").click();
      const setup = page.locator(".setup");
      await setup.locator(".times").getByText(type).click();
      await setup.getByText("White", { exact: true }).click();
      if (type === "Unlimited")
        await page.getByLabel("Coach Feedback").uncheck();
      await move(page, "e2", "e4");
      await expect(page.locator(".moves .badge")).toHaveCount(2, {
        timeout: 15000,
      });
      await expect(page.locator(".board .badge")).toHaveCount(1);
      await page.getByTitle("Previous").click();
      await expect(page.locator('.board [title="e4"] .badge')).toHaveCount(1);
      await expect(page.locator(".moves .badge")).toHaveCount(2);
    },
  );
}

test("stages themes and keeps drag working without coordinates", async ({
  page,
}) => {
  const studio = page.locator(".studio");
  async function open() {
    await page.getByTitle("Settings").click();
    await page
      .locator(".settingsDrawer")
      .getByRole("button", { name: "Themes" })
      .click();
  }
  await open();
  await studio.getByText("Forest", { exact: true }).click();
  await studio.getByText("Sounds", { exact: true }).click();
  await studio
    .getByLabel("Capture", { exact: true })
    .setInputFiles("src/pieces.wav");
  await expect(studio.getByText("Custom", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(() => localStorage.getItem("mistichess.audio.Capture")),
  ).toBeNull();
  await open();
  await expect(studio.getByText("Green", { exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await studio.getByText("Navy", { exact: true }).click();
  await studio.getByText("Pieces", { exact: true }).click();
  await studio.getByText("Additional colors").click();
  await studio.getByText("Onyx", { exact: true }).click();
  await studio.getByLabel("Coordinates").uncheck();
  await studio.getByText("Apply").click();
  await page.reload();
  await expect(page.locator(".setup").getByLabel("Board style")).toHaveValue(
    "Navy",
  );
  await expect(page.locator(".setup").getByLabel("Piece style")).toHaveValue(
    "Onyx",
  );
  await page.locator(".setup").getByTitle("Close").click();
  await expect(page.locator(".board small")).toHaveCount(0);
  await page
    .locator('[data-square="e2"] span')
    .dragTo(page.locator('[data-square="e4"]'));
  await expect(page.locator('[data-square="e4"] span')).toBeVisible();
});

test("applies and resets a sound from the mobile themes menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const studio = page.locator(".studio");
  const open = async () => {
    await page.locator("header nav").getByText("Themes").click();
    await studio.getByText("Sounds", { exact: true }).click();
  };
  await open();
  const apply = studio.getByRole("button", { name: "Apply" });
  await expect(apply).toBeInViewport({ ratio: 1 });
  await expect(studio.locator(".themeOptions")).toHaveCSS(
    "animation-name",
    "none",
  );
  await studio
    .getByLabel("Checkmate", { exact: true })
    .setInputFiles("src/pieces.wav");
  await expect(studio.getByText("Custom", { exact: true })).toBeVisible();
  await apply.click();
  const saved = () =>
    page.evaluate(() => !!localStorage.getItem("mistichess.audio.Checkmate"));
  expect(await saved()).toBe(true);
  await open();
  await studio.getByTitle("Reset · Checkmate").click();
  await apply.click();
  expect(await saved()).toBe(false);
});

test("shares the dark palette and keeps piece dimensions across reference sets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1344, height: 756 });
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(22, 24, 26)",
  );
  await expect(page.locator(".coach")).toHaveCSS(
    "background-color",
    "rgb(30, 33, 36)",
  );
  const knight = page.locator('[data-square="b1"] svg');
  // Measure the CSS box independently of the animated preview translation.
  const dimensions = (locator: Locator) =>
    locator.evaluate((el) => {
      const { width, height } = getComputedStyle(el);
      return [width, height];
    });
  const before = await dimensions(knight);
  await page.getByTitle("Settings").click();
  await page
    .locator(".settingsDrawer")
    .getByRole("button", { name: "Themes" })
    .click();
  const studio = page.locator(".studio");
  await studio.getByText("Pieces", { exact: true }).click();
  const sample = studio.locator(".sampleBoard svg").first();
  const size = await dimensions(sample);
  const sets = studio.locator(".themeOptions > .themeGrid button");
  await expect(sets).toHaveCount(12);
  for (const button of await sets.all()) {
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    expect(await dimensions(sample)).toEqual(size);
    await expect(studio.locator(".sampleBoard svg")).toHaveCount(32);
  }
  await studio.getByText("Apply").click();
  expect(await dimensions(knight)).toEqual(before);
});

test("keeps setup choices across settings and themes and starts a custom clock", async ({
  page,
}) => {
  await page.reload();
  const setup = page.locator(".setup");
  await setup.getByRole("switch", { name: "Coordinates" }).click();
  await expect(setup.locator(".sample small")).toHaveCount(0);
  await setup.getByRole("switch", { name: "Sounds" }).click();
  await setup.getByText("Custom").click();
  const minutes = setup.getByRole("spinbutton");
  await minutes.fill("0");
  await expect(setup.getByText("White", { exact: true })).toBeDisabled();
  await minutes.fill("7");
  await expect(setup.getByText("Themes")).toHaveCSS("border-top-width", "0px");
  await setup.getByText("Board vision").click();
  await expect(page.locator(".vision")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(minutes).toHaveValue("7");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await setup.getByText("Settings").click();
  await expect(page.locator(".settingsDrawer")).toHaveCSS(
    "animation-name",
    "settingsEnter",
  );
  await expect(setup).toBeVisible();
  await expect(page.locator(".settingsDrawer")).toBeVisible();
  expect(
    await page
      .locator(".settingsDrawer")
      .evaluate((el) => innerWidth - el.getBoundingClientRect().right),
  ).toBeLessThanOrEqual(13);
  await page.locator(".veil").getByTitle("Close").click();
  await setup.getByText("Themes").click();
  await expect(page.locator(".studio")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(minutes).toHaveValue("7");
  await setup.getByText("Random side").click();
  await expect(page.locator("time")).toHaveCount(2);
  await expect(page.locator(".activeClock")).toHaveText(/^(7:00|6:5\d)$/);
  await expect(page.getByTitle("Enable sound")).toBeVisible();
});

test("learns the board, resumes Beginner and climbs both stages on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByText("Lessons").click();
  const stage = page.locator(".lessonPath [aria-current]");
  await expect(stage).toContainText("Beginner");
  await expect(page.locator(".basics h2")).toContainText("Meet the board");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await move(page, "d2", "d4");
  await expect(page.locator(".objective")).toContainText("That move is legal");
  await expect(page.locator(".arrows path")).toHaveCount(1);
  await move(page, "e2", "e4");
  await expect(page.locator(".basics small")).toContainText("1/13");
  await page.reload();
  await page.locator(".setup").getByTitle("Close").click();
  await page.getByText("Lessons").click();
  await expect(page.locator(".basics h2")).toContainText("The pawn");
  await move(page, "e4", "d5");
  await page.getByText("Retry").click();
  await page.getByText("Get a hint").click();
  await expect(page.locator(".arrows path")).toHaveCount(1);
  await page.getByRole("button", { name: /Your first checkmate/ }).click();
  await move(page, "g2", "g7");
  await expect(page.locator(".objective")).toContainText("Well played!");
  await page.locator(".basics .primary").click();
  await expect(stage).toContainText("Adventure");
  await expect(page.locator(".course option:checked")).toContainText(
    "Italian Game",
  );
  const options = page.locator(".course option");
  const adventure = await options.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("value")),
  );
  expect(adventure).toHaveLength(30);
  await page.locator(".course").selectOption({ index: 29 });
  await page.getByText("Next lesson").click();
  await expect(page.locator(".course")).toHaveValue("4");
  await page.getByRole("button", { name: /Mastery/ }).click();
  await expect(options).toHaveCount(13);
  const mastery = await options.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("value")),
  );
  expect(new Set([...adventure, ...mastery]).size).toBe(43);
  await page.locator(".course").selectOption({ index: 12 });
  await page.getByText("Next lesson").click();
  await expect(page.locator(".course")).toHaveValue("6");
  await expect(stage).toContainText("Mastery");
  await expect(
    page.locator('optgroup[label="Endgame drills"] option:checked'),
  ).toHaveCount(1);
});

test("localizes Beginner and respects reduced motion across stages", async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem("mistichess.language", "it"));
  await page.reload();
  await page.locator(".setup").getByTitle("Chiudi").click();
  await page.getByText("Lezioni", { exact: true }).click();
  await expect(page.locator(".basics h2")).toContainText(
    "Conosci la scacchiera",
  );
  await expect(page.locator(".objective strong")).toHaveCSS(
    "animation-name",
    "promptEnter",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: /Avventura/ }).click();
  await expect(page.locator(".lessonIntro")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator(".course option:checked")).toContainText(
    "Partita italiana",
  );
  await page.getByRole("button", { name: /Padronanza/ }).click();
  await expect(page.locator(".course option:checked")).toContainText(
    "Finale di pedoni",
  );
  await expect(page.locator(".lessonPath [aria-current] svg")).toHaveCSS(
    "animation-name",
    "none",
  );
});

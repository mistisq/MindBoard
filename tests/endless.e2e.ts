import { expect, test } from "@playwright/test";
import { gzipSync } from "node:zlib";

// Restrict every request to the same Lichess diagram so a reload also
// exercises the exhausted-pool path, independent of the random theme.
for (const failFirst of [false, true]) {
  test(`Endless scores once and remembers a completed puzzle (retry ${failFirst})`, async ({
    page,
  }) => {
    await page.route("**/endless/*.bin", async (route) => {
      const match = route
        .request()
        .url()
        .match(/-(\d)\.bin$/);
      const body = gzipSync(
        JSON.stringify(
          match
            ? [
                {
                  id: "00bJi",
                  rating: 1427,
                  theme: Number(match[1]),
                  start: "7k/1p2R3/p3N3/3p4/2n5/2PK4/PP5r/8 b - - 4 36",
                  line: ["Rd2#"],
                },
              ]
            : [],
        ),
      );
      await route.fulfill({ body, contentType: "application/octet-stream" });
    });
    async function enter() {
      await page.goto("/");
      await page.locator(".setup").getByTitle("Close").click();
      await page.getByText("Puzzles", { exact: true }).click();
      await page.getByText("Endless", { exact: true }).click();
    }
    await enter();
    await expect(page.getByText(/#00bJi/)).toBeVisible();
    const square = (name: string) =>
      page.locator('.board [title="' + name + '"]');
    if (failFirst) {
      await square("h2").click();
      await square("h3").click();
      await expect(page.getByText(/Failed 1/)).toBeVisible();
      await page.getByText("Retry", { exact: true }).click();
    }
    await square("h2").click();
    await square("d2").click();
    await expect(page.getByText(/Well played/)).toBeVisible();
    await expect(page.locator("aside p[role=status]")).toContainText(
      failFirst ? "Solved 0 · Failed 1" : "Solved 1 · Failed 0",
    );
    await enter();
    await expect(page.getByText(/No fresh puzzles/)).toBeVisible();
  });
}

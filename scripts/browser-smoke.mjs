import assert from "node:assert/strict";
import { chromium } from "playwright";

const gameIds = [
  "AGT", "AGS", "AGP", "AGB", "AGI", "AGM", "AGF", "AGA",
  "AGC", "AG2", "AGMZ", "AGJ", "AGD", "AGR", "AGH", "AGW",
  "AGN", "AGX", "AGG", "AGK", "AGQ", "AGY", "AGZ"
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));

try {
  for (const viewport of [
    { name: "desktop", width: 1365, height: 900 },
    { name: "mobile", width: 390, height: 844 }
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("http://127.0.0.1:4173", { waitUntil: "domcontentloaded" });

    const cardCount = await page.locator("#games article.game").count();
    assert.equal(cardCount, 23, viewport.name + ": all 23 game cards must render");

    for (const id of gameIds) {
      const launch = page.locator('#games [data-p="' + id + '"]').first();
      await launch.click();
      await page.locator("#modal.show").waitFor({ state: "visible" });

      await page.locator("#start").click();
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector("#overlay")).display === "none"
      );

      await page.locator("#pause").click();
      assert.equal((await page.locator("#status").textContent()).trim(), "PAUSED",
        viewport.name + " " + id + ": pause must work");

      await page.locator("#start").click();
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector("#overlay")).display === "none"
      );
      assert.equal((await page.locator("#status").textContent()).trim(), "PLAYING",
        viewport.name + " " + id + ": resume must work");

      await page.locator("#close").click();
      await page.locator("#modal").waitFor({ state: "hidden" });
    }
    console.log(viewport.name + ": all 23 games opened, started, paused, resumed and closed.");
  }

  assert.deepEqual(pageErrors, [], "browser must not emit uncaught page errors");
  console.log("Browser smoke tests passed on desktop and mobile viewports.");
} finally {
  await browser.close();
}

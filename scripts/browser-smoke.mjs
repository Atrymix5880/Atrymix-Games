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
    if (viewport.name === "mobile") {
      const pageOverflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      assert.equal(pageOverflows, false, "mobile page must not have horizontal overflow");
    }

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

  // Mobile controls must be visible and occupy separate touch targets.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://127.0.0.1:4173", { waitUntil: "domcontentloaded" });
  await page.locator('#games [data-p="AGT"]').first().click();
  await page.locator("#start").click();
  const touchButtons = page.locator("#touchpad button");
  assert.equal(await touchButtons.count(), 5, "Tetris must expose five mobile control buttons");
  const touchBoxes = await touchButtons.evaluateAll(elements => elements.map(el => {
    const r = el.getBoundingClientRect();
    return { x:r.x, y:r.y, right:r.right, bottom:r.bottom };
  }));
  for (let i=0;i<touchBoxes.length;i++) for (let j=i+1;j<touchBoxes.length;j++) {
    const a=touchBoxes[i], b=touchBoxes[j];
    const overlap=a.x<b.right && a.right>b.x && a.y<b.bottom && a.bottom>b.y;
    assert.equal(overlap, false, "Tetris mobile touch targets must not overlap");
  }
  await page.locator("#close").click();
  await page.locator("#modal").waitFor({ state: "hidden" });

  // Exercise actual moves and win/reveal paths, not just the shell lifecycle.
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto("http://127.0.0.1:4173", { waitUntil: "domcontentloaded" });

  async function launchGame(id) {
    await page.locator('#games [data-p="' + id + '"]').first().click();
    await page.locator("#modal.show").waitFor({ state: "visible" });
    await page.locator("#start").click();
    await page.waitForFunction(
      () => getComputedStyle(document.querySelector("#overlay")).display === "none"
    );
  }
  async function closeGame() {
    await page.locator("#close").click();
    await page.locator("#modal").waitFor({ state: "hidden" });
  }

  // Tetris: hard drop must award points.
  await launchGame("AGT");
  await page.keyboard.down("Space");
  await page.waitForTimeout(110);
  await page.keyboard.up("Space");
  assert.ok(Number(await page.locator("#score").textContent()) > 0, "Tetris hard drop must score");
  await closeGame();

  // Jumper: holding Up through a landing must trigger the higher jump.
  await launchGame("AGJ");
  await page.keyboard.down("ArrowUp");
  await page.waitForFunction(() => typeof world !== "undefined" && world && world.v < -13,
    { timeout: 8000 });
  await page.keyboard.up("ArrowUp");
  await closeGame();

  // Pong: switching to local mode must enable the second paddle.
  await launchGame("AGP");
  await page.locator("#gameMode").click();
  assert.equal(await page.evaluate(() => world.mode), "local", "Pong must switch to local two-player mode");
  const pongBefore = await page.evaluate(() => world.cy);
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(120);
  await page.keyboard.up("ArrowUp");
  assert.ok((await page.evaluate(() => world.cy)) < pongBefore,
    "Pong player two must move the right paddle with Arrow Up");
  await closeGame();

  // Air Hockey has its own field and the second local striker.
  await launchGame("AGH");
  await page.locator("#gameMode").click();
  assert.equal(await page.evaluate(() => world.mode), "local",
    "Air Hockey must switch to local two-player mode");
  const hockeyBefore = await page.evaluate(() => world.cy);
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(120);
  await page.keyboard.up("ArrowUp");
  assert.ok((await page.evaluate(() => world.cy)) < hockeyBefore,
    "Air Hockey player two must move the right striker with Arrow Up");
  await closeGame();

  // Connect Four: a vertical four-in-a-row must finish the round.
  await launchGame("AGC");
  for (const column of [0, 1, 0, 1, 0, 1, 0]) {
    await page.locator("#domboard .cell").nth(column).click();
  }
  assert.equal((await page.locator("#status").textContent()).trim(), "FINISHED",
    "Connect Four must detect a vertical win");
  assert.match(await page.locator("#ovtitle").textContent(), /Player 1 wins/i);
  await closeGame();

  // Minesweeper: first reveal is safe and reveals at least the selected cell.
  await launchGame("AGMZ");
  await page.locator("#domboard .cell").first().click();
  assert.ok(await page.locator("#domboard .cell.on").count() > 0,
    "Minesweeper must reveal safe cells on the first click");
  await closeGame();

  // 2048: one swipe must change the board with a single input gesture.
  await page.setViewportSize({ width: 390, height: 844 });
  await launchGame("AG2");
  const boardBefore = await page.evaluate(() => JSON.stringify(world.b));
  const gameCanvas = page.locator("#canvas");
  const canvasBox = await gameCanvas.boundingBox();
  const swipeX = canvasBox.x + canvasBox.width * 0.62;
  const swipeY = canvasBox.y + canvasBox.height * 0.5;
  await page.mouse.move(swipeX, swipeY);
  await page.mouse.down();
  await page.mouse.move(swipeX - 100, swipeY, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(
    before => JSON.stringify(world.b) !== before,
    boardBefore,
    { timeout: 2500 }
  );
  const afterSwipe = await page.evaluate(() => JSON.stringify(world.b));
  await page.waitForTimeout(180);
  assert.equal(await page.evaluate(() => JSON.stringify(world.b)), afterSwipe,
    "one swipe must not repeat as multiple 2048 moves");
  await closeGame();

  // Sokoban: movement and undo must restore the player position.
  await launchGame("AGQ");
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(
    () => document.querySelectorAll("#domboard .cell")[44]?.textContent === "●"
  );
  await page.locator("#domboard button.secondary").click();
  await page.waitForFunction(
    () => document.querySelectorAll("#domboard .cell")[43]?.textContent === "●"
  );
  await closeGame();

  // Mahjong: the open matching outer pair can be removed.
  await launchGame("AGZ");
  await page.locator("#domboard .cell").nth(2).click();
  await page.locator("#domboard .cell").nth(9).click();
  assert.equal(
    await page.locator("#domboard .cell").nth(2).evaluate(el => getComputedStyle(el).visibility),
    "hidden",
    "Mahjong must remove a matching free pair"
  );
  await closeGame();

  // Lights Out: a tile click must update the score.
  await launchGame("AGY");
  await page.locator("#domboard .cell").first().click();
  assert.equal((await page.locator("#score").textContent()).trim(), "5",
    "Lights Out move must update the score");
  await closeGame();

  // Music Keys: the first expected note in the challenge must advance the sequence.
  await launchGame("AGM");
  await page.locator("#challengeMode").click();
  await page.locator('#domboard [data-n="0"]').click();
  assert.match(await page.locator("#pianoStatus").textContent(), /1\s*\/\s*8/,
    "Music Keys challenge must accept the first note");
  await closeGame();

  // Bubble Shooter: a shot must occupy the first free cell in the chosen column.
  await launchGame("AGX");
  await page.locator("#domboard .cell").nth(4).click();
  assert.equal((await page.locator("#domboard .cell").nth(44).textContent()).trim(), "●",
    "Bubble Shooter must place the shot in the selected column");
  await closeGame();

  // Whack-a-Mole: hitting the visible target must award points.
  await launchGame("AGW");
  await page.locator("#domboard .cell").filter({ hasText: "●" }).first().click();
  assert.ok(Number(await page.locator("#score").textContent()) >= 10,
    "Whack-a-Mole target hit must score");
  await closeGame();

  assert.deepEqual(pageErrors, [], "browser must not emit uncaught page errors");
  console.log("Browser smoke tests passed on desktop and mobile viewports.");
} finally {
  await browser.close();
}

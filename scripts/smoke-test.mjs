import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "index.html must contain the application script");

// Parse the application script without executing browser-dependent code.
assert.doesNotThrow(() => new Function(scriptMatch[1]), "application JavaScript must be syntactically valid");

const gamesBlock = html.match(/const G=\[([\s\S]*?)\];/);
assert.ok(gamesBlock, "game catalogue must be present");
const games = [...gamesBlock[1].matchAll(/\["([^"]+)","([^"]+)"/g)]
  .map(([, id, name]) => ({ id, name }));

const expectedIds = [
  "AGT", "AGS", "AGP", "AGB", "AGI", "AGM", "AGF", "AGA",
  "AGC", "AG2", "AGMZ", "AGJ", "AGD", "AGR", "AGH", "AGW",
  "AGN", "AGX", "AGG", "AGK", "AGQ", "AGY", "AGZ"
];

assert.equal(games.length, 23, "catalogue must contain exactly 23 games");
assert.equal(new Set(games.map(game => game.id)).size, 23, "game IDs must be unique");
assert.equal(new Set(games.map(game => game.name)).size, 23, "game names must be unique");
assert.deepEqual(
  [...games.map(game => game.id)].sort(),
  [...expectedIds].sort(),
  "catalogue IDs must match the planned game set"
);

for (const requiredId of ["modal", "canvas", "overlay", "touchpad", "games", "homePanels", "panel"]) {
  assert.ok(html.includes('id="' + requiredId + '"'), "missing required UI element: " + requiredId);
}

console.log("Atrymix Games smoke checks passed: 23 unique games, required UI elements, valid JavaScript.");

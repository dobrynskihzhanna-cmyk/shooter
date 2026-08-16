import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const gameSource = await readFile(new URL("../public/game.js", import.meta.url), "utf8");
const trackerSource = await readFile(new URL("../public/game-tracker.js", import.meta.url), "utf8");

test("maps built-in missions to exact tracker topic names", () => {
  assert.match(gameSource, /"to-be":\s*"TO BE"/);
  assert.match(gameSource, /"can":\s*"CAN"/);
  assert.match(gameSource, /"have-got":\s*"HAVE GOT"/);
  assert.match(gameSource, /startAttempt\(TRACKER_TOPICS\[topic\.id\]\|\|topic\.title\)/);
});

test("passes the completed attempt topic to the shared reporter", () => {
  assert.match(trackerSource, /topic:\s*currentAttempt\.topic/);
  assert.match(trackerSource, /reporter\.submitGameResult\(payload\)/);
});

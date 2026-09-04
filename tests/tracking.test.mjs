import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const gameSource = await readFile(new URL("../public/game.js", import.meta.url), "utf8");
const trackerSource = await readFile(new URL("../public/game-tracker.js", import.meta.url), "utf8");

test("maps built-in missions to exact tracker topic names", () => {
  assert.match(gameSource, /"to-be":\s*"TO BE"/);
  assert.match(gameSource, /"can":\s*"CAN"/);
  assert.match(gameSource, /"have-got":\s*"HAVE GOT"/);
  assert.match(gameSource, /startAttempt\(TRACKER_TOPICS\[topic\.id\]\|\|topic\.title,topic\.id,topic\.title\)/);
});

test("passes the completed attempt topic to the shared reporter", () => {
  assert.match(trackerSource, /topic:\s*currentAttempt\.topic/);
  assert.match(trackerSource, /reporter\.submitGameResult\(payload\)/);
});

test("passes the real mission id and title in result details", () => {
  assert.match(trackerSource, /experience:\s*ACTIVITY_ID/);
  assert.match(trackerSource, /missionId:\s*currentAttempt\.missionId/);
  assert.match(trackerSource, /missionTitle:\s*currentAttempt\.missionTitle/);
  for (const [missionId, missionTitle] of [
    ["to-be", "To Be"], ["can", "Can"], ["have-got", "Have Got"]
  ]) {
    assert.match(gameSource, new RegExp(`id:\\s*"${missionId}",title:\\s*"${missionTitle}"`));
  }
});

test("uses the API reporter with the stable Grammar Shooter activity id", () => {
  assert.match(trackerSource, /const ACTIVITY_ID = "grammar-shooter"/);
  assert.match(trackerSource, /get\("assignment"\)/);
  assert.match(trackerSource, /backend: "api"/);
  assert.match(trackerSource, /activityId: ACTIVITY_ID/);
  assert.doesNotMatch(trackerSource, /firebaseConfig|signInAnonymously|get\("student"\)/);
});

test("blocks submission without assignment and sends the API result fields", () => {
  assert.match(trackerSource, /if \(!assignment\) return Promise\.resolve\(null\)/);
  assert.match(trackerSource, /if \(!reporter\) return null/);
  for (const field of [
    "correctAnswers", "totalTasks", "errors", "percentage", "durationSeconds",
    "completed", "topic", "details"
  ]) {
    assert.match(trackerSource, new RegExp(`${field}(?::|,)`));
  }
});

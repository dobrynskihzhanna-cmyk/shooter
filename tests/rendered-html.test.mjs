import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the Grammar Shooter frame", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<iframe[^>]*class="game-frame"[^>]*>/i);
  assert.match(html, /src="\/game\.html"/i);
  assert.match(html, /title="Grammar Shooter"/i);
  assert.match(html, /Grammar Shooter — английский в игре/);
});

test("the static game shell loads the tracker before the game", async () => {
  const html = await readFile(new URL("../public/game.html", import.meta.url), "utf8");
  const trackerIndex = html.indexOf('src="./game-tracker.js"');
  const gameIndex = html.indexOf('src="./game.js"');

  assert.match(html, /<div id="app"><\/div>/);
  assert.ok(trackerIndex >= 0);
  assert.ok(gameIndex > trackerIndex);
});

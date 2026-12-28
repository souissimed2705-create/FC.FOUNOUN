import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";

const origin = "https://example.test";
const unavailableEnv = {
  AI: { run: async () => { throw new Error("AI must not be called before scholarly approval"); } },
  ASK_RATE_LIMIT: { get: async () => null, put: async () => undefined },
  ASSETS: { fetch: async () => new Response("not expected", { status: 404 }) }
} as any;

test("GET keeps the icon unavailable until Mukhtasar Khalil and Minah al-Jalil passages are reviewed", async () => {
  const response = await onRequestGet({
    request: new Request(origin + "/api/library-search"),
    env: unavailableEnv
  });
  const data = await response.json() as any;
  assert.equal(response.status, 503);
  assert.equal(data.searchAvailable, false);
  assert.equal(data.searchMode, "internal-maliki-library");
  assert.equal(data.answerEngineAvailable, false);
  assert.match(data.message, /مختصر خليل ومنح الجليل/);
  assert.match(data.message, /المراجعة العلمية/);
});

test("POST refuses to generate a fiqh answer before the approved Maliki passages are reviewed", async () => {
  const response = await onRequestPost({
    request: new Request(origin + "/api/library-search", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question: "ما حكم هذه المسألة؟" })
    }),
    env: unavailableEnv
  });
  const data = await response.json() as any;
  assert.equal(response.status, 200);
  assert.equal(data.status, "insufficient_sources");
  assert.equal(data.searchMode, "internal-maliki-library");
  assert.deepEqual(data.sources, []);
  assert.match(data.answer, /مختصر خليل ومنح الجليل/);
  assert.match(data.answer, /لم تُعتمد علمياً/);
});

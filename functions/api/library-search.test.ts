import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";

const origin = "https://example.test";

test("GET keeps Ask in Din closed until Dardir and Minah source texts are prepared and reviewed", async () => {
  const response = await onRequestGet({
    request: new Request(origin + "/api/library-search"),
  });
  const data = await response.json() as any;
  assert.equal(response.status, 503);
  assert.equal(data.searchAvailable, false);
  assert.equal(data.searchMode, "internal-maliki-library");
  assert.equal(data.answerEngineAvailable, false);
  assert.deepEqual(data.approvedSources, [
    "الشرح الصغير للدردير على أقرب المسالك",
    "منح الجليل شرح مختصر خليل",
  ]);
  assert.match(data.message, /الشرح الصغير/);
  assert.match(data.message, /منح الجليل/);
  assert.match(data.message, /المراجعة/);
  assert.doesNotMatch(data.message, /مختصر خليل وحده|متن مختصر خليل/);
});

test("POST refuses to generate a fiqh answer while the two approved libraries are being prepared", async () => {
  const response = await onRequestPost({
    request: new Request(origin + "/api/library-search", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question: "ما حكم هذه المسألة؟" }),
    }),
  });
  const data = await response.json() as any;
  assert.equal(response.status, 200);
  assert.equal(data.status, "insufficient_sources");
  assert.equal(data.searchMode, "internal-maliki-library");
  assert.deepEqual(data.sources, []);
  assert.match(data.answer, /الشرح الصغير/);
  assert.match(data.answer, /منح الجليل/);
  assert.match(data.answer, /لا يصدر التطبيق أحكاماً فقهية/);
});

test("POST validates malformed and empty questions without invoking an answer engine", async () => {
  const invalid = await onRequestPost({
    request: new Request(origin + "/api/library-search", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: "{",
    }),
  });
  assert.equal(invalid.status, 400);

  const empty = await onRequestPost({
    request: new Request(origin + "/api/library-search", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question: "  " }),
    }),
  });
  assert.equal(empty.status, 400);
});

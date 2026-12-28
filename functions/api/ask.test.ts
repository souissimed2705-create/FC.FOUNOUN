import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./ask";

const origin = "https://example.test";

test("GET keeps the legacy answer endpoint closed and names only the two approved references", async () => {
  const response = await onRequestGet({
    request: new Request(origin + "/api/ask"),
  });
  const data = await response.json() as any;
  assert.equal(response.status, 503);
  assert.equal(data.ready, false);
  assert.equal(data.approvedSourcesRequired, 2);
  assert.deepEqual(data.approvedSources, [
    "الشرح الصغير للدردير على أقرب المسالك",
    "منح الجليل شرح مختصر خليل",
  ]);
  assert.match(data.message, /لا يصدر التطبيق أحكاماً فقهية/);
});

test("POST refuses to answer while the two approved references remain under review", async () => {
  const response = await onRequestPost({
    request: new Request(origin + "/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question: "ما حكم هذه المسألة؟" }),
    }),
  });
  const data = await response.json() as any;
  assert.equal(response.status, 200);
  assert.equal(data.status, "insufficient_sources");
  assert.deepEqual(data.sources, []);
  assert.equal(data.searchMode, "internal-maliki-library");
  assert.match(data.answer, /الشرح الصغير/);
  assert.match(data.answer, /منح الجليل/);
});

test("POST validates malformed, empty and oversized questions", async () => {
  const malformed = await onRequestPost({
    request: new Request(origin + "/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: "{",
    }),
  });
  assert.equal(malformed.status, 400);

  const empty = await onRequestPost({
    request: new Request(origin + "/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question: "  " }),
    }),
  });
  assert.equal(empty.status, 400);

  const oversized = await onRequestPost({
    request: new Request(origin + "/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question: "س".repeat(1201) }),
    }),
  });
  assert.equal(oversized.status, 413);
});

test("foreign origins are rejected", async () => {
  const response = await onRequestPost({
    request: new Request(origin + "/api/ask", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Origin: "https://attacker.invalid",
      },
      body: JSON.stringify({ question: "ما حكم هذه المسألة؟" }),
    }),
  });
  assert.equal(response.status, 403);
});

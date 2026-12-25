import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";

const index = {
  status: "search-only",
  reviewStatus: "pending",
  scholarlyReviewStatus: "pending",
  counts: { khalil: 1, minah: 1, total: 2 },
  passages: [
    {
      id: "khalil-1",
      text: "واجبات الغسل والنية والموالاة",
      kind: "matn",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "مختصر خليل", author: "خليل بن إسحاق", digitalLocator: "PageV01P022" }
    },
    {
      id: "minah-1",
      text: "شرح واجبات الغسل والنية والموالاة",
      kind: "commentary",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "منح الجليل شرح مختصر خليل", author: "عليش", volume: 1, digitalLocator: "PageV01P124" }
    }
  ]
};

function context() {
  const env = {
    ASSETS: {
      fetch: async () => new Response(JSON.stringify(index), {
        headers: { "content-type": "application/json" }
      })
    },
    ASK_RATE_LIMIT: { get: async () => null, put: async () => undefined }
  };
  const request = new Request("https://example.test/api/library-search", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Origin": "https://example.test",
      "CF-Connecting-IP": "192.0.2.15"
    },
    body: JSON.stringify({ question: "ما واجبات الغسل؟" })
  });
  return { env, request };
}

test("search readiness reports both books without claiming scholarly approval", async () => {
  const { env } = context();
  const response = await onRequestGet({
    request: new Request("https://example.test/api/library-search"),
    env
  });
  const data = await response.json() as {
    searchAvailable: boolean;
    scholarlyAnsweringAvailable: boolean;
    counts: { khalil: number; minah: number };
  };
  assert.equal(data.searchAvailable, true);
  assert.equal(data.scholarlyAnsweringAvailable, false);
  assert.equal(data.counts.khalil, 1);
  assert.equal(data.counts.minah, 1);
});

test("search returns passages from both books while keeping their review status pending", async () => {
  const { env, request } = context();
  const response = await onRequestPost({ request, env });
  const data = await response.json() as {
    status: string;
    matches: Array<{ work: string; reviewStatus: string; scholarlyReviewStatus: string }>;
  };
  assert.equal(data.status, "search_only");
  assert.deepEqual(new Set(data.matches.map(match => match.work)), new Set([
    "مختصر خليل",
    "منح الجليل شرح مختصر خليل"
  ]));
  assert.ok(data.matches.every(match =>
    match.reviewStatus === "pending" && match.scholarlyReviewStatus === "pending"
  ));
});

import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";

const origin = "https://example.test";
const dardirText = "ومن شروط الوضوء النية وغسل الوجه واليدين ومسح الرأس وغسل الرجلين مع الترتيب والموالاة.";
const minahText = "ويشرح عليش أحكام الوضوء وشروط النية وغسل الوجه ومسح الرأس مع بيان التفصيل والقيود.";

function context(question: string, options: { withAI?: boolean; withAssets?: boolean; aiResponse?: string; aiResponseShape?: "choices" } = {}) {
  const passages = [
    {
      id: "dardir-1", text: dardirText, reviewStatus: "pending", scholarlyReviewStatus: "pending",
      source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير", digitalLocator: "PDF page 120", section: "باب الوضوء" }
    },
    {
      id: "minah-1", text: minahText, reviewStatus: "pending", scholarlyReviewStatus: "pending",
      source: { work: "منح الجليل شرح مختصر خليل", author: "عليش", digitalLocator: "PageV01P120", section: "باب الوضوء" }
    }
  ];
  const manifest = { chunksBySource: {
    "الشرح الصغير للدردير على أقرب المسالك": ["search-index-dardir.json"],
    "منح الجليل شرح مختصر خليل": ["search-index-minah.json"]
  }, counts: { dardir: 1, minah: 1, total: 2 } };
  const assets = options.withAssets === false ? undefined : {
    fetch: async (request: Request) => {
      const path = new URL(request.url).pathname;
      const body = path.endsWith("search-index.json") ? manifest : { passages };
      return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    }
  };
  const ai = options.withAI === false ? undefined : {
    run: async () => options.aiResponseShape === "choices"
      ? { choices: [{ message: { content: options.aiResponse || "تبيّن الشواهد أن الوضوء يشتمل على النية وغسل الوجه واليدين ومسح الرأس وغسل الرجلين، مع مراعاة ما ذكره المرجع من ترتيب وموالاة." } }] }
      : { response: options.aiResponse || "تبيّن الشواهد أن الوضوء يشتمل على النية وغسل الوجه واليدين ومسح الرأس وغسل الرجلين، مع مراعاة ما ذكره المرجع من ترتيب وموالاة." }
  };
  return {
    request: new Request(origin + "/api/library-search", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question })
    }),
    env: { AI: ai, ASSETS: assets }
  } as any;
}

test("GET reports ready only when the AI and full-text asset bindings exist", async () => {
  const response = await onRequestGet({ request: new Request(origin + "/api/library-search"), env: context("").env });
  const data = await response.json() as any;
  assert.equal(response.status, 200);
  assert.equal(data.searchAvailable, true);
  assert.equal(data.answerEngineAvailable, true);
  assert.equal(data.counts.total, 2);
});

test("POST searches pending full-text passages and prefers Dardir before Minah", async () => {
  const response = await onRequestPost(context("ما شروط الوضوء والنية؟"));
  const data = await response.json() as any;
  assert.equal(response.status, 200);
  assert.equal(data.status, "answered");
  assert.equal(data.sources.length, 1);
  assert.equal(data.sources[0].work, "الشرح الصغير للدردير على أقرب المسالك");
  assert.equal(data.sources[0].digitalLocator, "PDF page 120");
});

test("POST uses Minah only when no relevant Dardir passage is found", async () => {
  const ctx = context("ما شروط الوضوء والنية؟");
  const originalFetch = ctx.env.ASSETS.fetch;
  ctx.env.ASSETS.fetch = async (request: Request) => {
    const path = new URL(request.url).pathname;
    if (path.endsWith("search-index.json")) return new Response(JSON.stringify({ chunksBySource: {
      "الشرح الصغير للدردير على أقرب المسالك": ["search-index-dardir.json"],
      "منح الجليل شرح مختصر خليل": ["search-index-minah.json"]
    }, counts: { dardir: 1, minah: 1, total: 2 } }));
    const passages = [
      { id: "dardir-unrelated", text: "أحكام البيع والشراء وشروط العقد والقبض", reviewStatus: "pending", scholarlyReviewStatus: "pending", source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير", digitalLocator: "PDF page 90" } },
      { id: "minah-1", text: minahText, reviewStatus: "pending", scholarlyReviewStatus: "pending", source: { work: "منح الجليل شرح مختصر خليل", author: "عليش", digitalLocator: "PageV01P120" } }
    ];
    return new Response(JSON.stringify({ passages }));
  };
  const response = await onRequestPost(ctx);
  const data = await response.json() as any;
  assert.equal(data.status, "answered");
  assert.equal(data.sources[0].work, "منح الجليل شرح مختصر خليل");
  assert.match(data.note, /منح الجليل/);
});

test("POST refuses to answer if no passage matches the question", async () => {
  const response = await onRequestPost(context("ما حكم زراعة الطماطم في المريخ؟"));
  const data = await response.json() as any;
  assert.equal(data.status, "insufficient_sources");
  assert.deepEqual(data.sources, []);
  assert.match(data.answer, /لن أعطيك حكماً بالتخمين/);
});

test("POST fails closed when AI or assets are missing", async () => {
  const ctx = context("ما شروط الوضوء والنية؟", { withAI: false });
  const response = await onRequestPost(ctx);
  assert.equal(response.status, 503);
  assert.equal((await response.json() as any).status, "search_unavailable");
});

test("foreign origins are rejected", async () => {
  const ctx = context("ما شروط الوضوء والنية؟");
  ctx.request = new Request(origin + "/api/library-search", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: "https://attacker.invalid" },
    body: JSON.stringify({ question: "ما شروط الوضوء والنية؟" })
  });
  const response = await onRequestPost(ctx);
  assert.equal(response.status, 403);
});


test("POST accepts the chat-completion response shape used by current Workers AI models", async () => {
  const ctx = context("ما شروط الوضوء والنية؟", { aiResponseShape: "choices" });
  const response = await onRequestPost(ctx);
  const data = await response.json() as any;
  assert.equal(data.status, "answered");
  assert.match(data.answer, /الوضوء/);
});

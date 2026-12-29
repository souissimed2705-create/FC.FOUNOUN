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
  let aiCallCount = 0;
  const ai = options.withAI === false ? undefined : {
    run: async () => {
      aiCallCount += 1;
      const content = aiCallCount === 1
        ? JSON.stringify({ action: "proceed" })
        : options.aiResponse || "تبيّن الشواهد أن الوضوء يشتمل على النية وغسل الوجه واليدين ومسح الرأس وغسل الرجلين، مع مراعاة ما ذكره المرجع من ترتيب وموالاة.";
      return options.aiResponseShape === "choices"
        ? { choices: [{ message: { content } }] }
        : { response: content };
    }
  };
  const rateValues = new Map<string, string>();
  const rateLimit = {
    get: async (key: string) => rateValues.get(key) || null,
    put: async (key: string, value: string) => { rateValues.set(key, value); }
  };
  return {
    rateValues,
    request: new Request(origin + "/api/library-search", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: origin },
      body: JSON.stringify({ question })
    }),
    env: { AI: ai, ASSETS: assets, ASK_RATE_LIMIT: rateLimit, PUBLIC_ASK_ENABLED: "true" }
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
  assert.equal(data.sources.length, 2);
  assert.equal(data.sources[0].work, "الشرح الصغير للدردير على أقرب المسالك");
  assert.equal(data.sources[0].digitalLocator, "PDF page 120");
  assert.equal(data.sources[1].work, "منح الجليل شرح مختصر خليل");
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

test("POST asks one factual follow-up before searching when a material detail is missing", async () => {
  const ctx = context("دخلت المسجد والإمام يصلي العصر وأخاف أن تفوتني الجماعة، هل أتيمم أم أتوضأ؟");
  ctx.env.AI.run = async () => ({
    response: JSON.stringify({
      action: "clarify",
      question: "هل الماء موجود ويمكنك استعماله، أم أنك لم تجد ماءً للوضوء؟"
    })
  });
  const response = await onRequestPost(ctx);
  const data = await response.json() as any;
  assert.equal(response.status, 200);
  assert.equal(data.status, "clarification_needed");
  assert.match(data.clarificationQuestion, /هل الماء موجود/);
  assert.deepEqual(data.sources, []);
});

test("POST completes the clarification round trip and searches with the user's added fact", async () => {
  const originalQuestion = "دخلت المسجد والإمام يصلي العصر وأخاف أن تفوتني الجماعة، هل أتيمم أم أتوضأ؟";
  const clarificationAnswer = "الماء موجود ويمكنني استعماله.";
  const ctx = context(originalQuestion);
  ctx.env.ASSETS.fetch = async (request: Request) => {
    const path = new URL(request.url).pathname;
    if (path.endsWith("search-index.json")) {
      return new Response(JSON.stringify({
        chunksBySource: {
          "الشرح الصغير للدردير على أقرب المسالك": ["search-index-dardir.json"],
          "منح الجليل شرح مختصر خليل": ["search-index-minah.json"]
        },
        counts: { dardir: 1, minah: 1, total: 2 }
      }));
    }
    return new Response(JSON.stringify({ passages: [{
      id: "dardir-tayammum", text: "أحكام التيمم والماء والوضوء وشروط استعمال الماء في الطهارة.",
      reviewStatus: "pending", scholarlyReviewStatus: "pending",
      source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير", digitalLocator: "PDF page 140", section: "باب التيمم" }
    }] }));
  };
  const aiInputs: string[] = [];
  let aiCall = 0;
  ctx.env.AI.run = async (_model: string, input: any) => {
    aiCall += 1;
    aiInputs.push(input.messages?.[1]?.content || "");
    if (aiCall === 1) {
      return { response: JSON.stringify({
        action: "clarify",
        question: "هل الماء موجود ويمكنك استعماله؟"
      }) };
    }
    if (aiCall === 2) return { response: JSON.stringify({ action: "proceed" }) };
    return { response: "لا تكفي الشواهد المسترجعة لإثبات الحكم في هذه الصورة، لذلك لا أستطيع الجزم." };
  };

  const firstResponse = await onRequestPost(ctx);
  const firstData = await firstResponse.json() as any;
  assert.equal(firstData.status, "clarification_needed");
  assert.equal(aiCall, 1);

  ctx.request = new Request(origin + "/api/library-search", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: origin },
    body: JSON.stringify({ question: originalQuestion, clarifications: [clarificationAnswer] })
  });
  const secondResponse = await onRequestPost(ctx);
  const secondData = await secondResponse.json() as any;

  assert.equal(secondResponse.status, 200);
  assert.equal(secondData.status, "answered");
  assert.ok(secondData.sources.length > 0);
  assert.equal(secondData.sources[0].work, "الشرح الصغير للدردير على أقرب المسالك");
  assert.match(secondData.answer, /لا تكفي الشواهد المسترجعة/);
  assert.ok(aiInputs[2].includes(originalQuestion));
  assert.ok(aiInputs[2].includes(clarificationAnswer));
  assert.equal(aiCall, 3);
});

test("POST fails closed when the clarification triage response is malformed", async () => {
  const ctx = context("دخلت المسجد والإمام يصلي وأخاف أن تفوتني الجماعة، هل أتيمم أم أتوضأ؟");
  ctx.env.AI.run = async () => ({ response: "not valid JSON" });
  const response = await onRequestPost(ctx);
  const data = await response.json() as any;
  assert.equal(response.status, 200);
  assert.equal(data.status, "answer_failed");
  assert.deepEqual(data.sources, []);
  assert.match(data.answer, /أوقفنا إصدار الحكم/);
});

test("POST refuses to answer if no passage matches the question", async () => {
  const response = await onRequestPost(context("ما حكم زراعة الطماطم في المريخ؟"));
  const data = await response.json() as any;
  assert.equal(data.status, "insufficient_sources");
  assert.deepEqual(data.sources, []);
  assert.match(data.answer, /لن أعطيك حكماً بالتخمين/);
});

test("POST fails closed when AI, assets, rate limiting, or enable flag are missing", async () => {
  const ctx = context("ما شروط الوضوء والنية؟", { withAI: false });
  const response = await onRequestPost(ctx);
  assert.equal(response.status, 503);
  assert.equal((await response.json() as any).status, "search_unavailable");
  const noKv = context("ما شروط الوضوء والنية؟");
  delete noKv.env.ASK_RATE_LIMIT;
  const noKvResponse = await onRequestPost(noKv);
  assert.equal(noKvResponse.status, 503);
  const disabled = context("ما شروط الوضوء والنية؟");
  disabled.env.PUBLIC_ASK_ENABLED = "false";
  const disabledResponse = await onRequestPost(disabled);
  assert.equal(disabledResponse.status, 503);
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

test("POST rate-limits by a hashed client fingerprint without storing the question", async () => {
  const ctx = context("ما شروط الوضوء والنية؟");
  const makeRequest = () => new Request(origin + "/api/library-search", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: origin, "CF-Connecting-IP": "203.0.113.7" },
    body: JSON.stringify({ question: "ما شروط الوضوء والنية؟" })
  });
  for (let i = 0; i < 12; i += 1) {
    ctx.request = makeRequest();
    const response = await onRequestPost(ctx);
    assert.equal(response.status, 200);
  }
  ctx.request = makeRequest();
  const blocked = await onRequestPost(ctx);
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json() as any).status, "rate_limited");
  const values = [...ctx.rateValues.values()] as string[];
  assert.equal(values.length, 1);
  assert.match(values[0], /"count":12/);
  assert.equal(values.some((value: string) => value.includes("ما شروط الوضوء")), false);
});

test("Pages Functions static assets are loaded through context.next when no ASSETS binding exists", async () => {
  const ctx = context("ما شروط الوضوء والنية؟");
  delete ctx.env.ASSETS;
  const manifest = {
    chunksBySource: {
      "الشرح الصغير للدردير على أقرب المسالك": ["search-index-dardir.json"],
      "منح الجليل شرح مختصر خليل": ["search-index-minah.json"]
    },
    counts: { dardir: 1, minah: 1, total: 2 }
  };
  ctx.next = async (request: Request) => {
    const path = new URL(request.url).pathname;
    const body = path.endsWith("search-index.json") ? manifest : {
      passages: [{
        id: "dardir-pages", text: dardirText, reviewStatus: "pending", scholarlyReviewStatus: "pending",
        source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير", digitalLocator: "PDF page 120" }
      }]
    };
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  };
  const response = await onRequestPost(ctx);
  const data = await response.json() as any;
  assert.equal(data.status, "answered");
  assert.equal(data.sources[0].work, "الشرح الصغير للدردير على أقرب المسالك");
});

test("searches every Minah source shard while keeping the Dardir matches first", async () => {
  const ctx = context("ما شروط الوضوء والنية؟");
  const minahFiles = Array.from({ length: 19 }, (_, index) => `search-index-minah-${String(index + 1).padStart(2, "0")}.json`);
  let minahFetches = 0;
  ctx.env.ASSETS.fetch = async (request: Request) => {
    const path = new URL(request.url).pathname;
    if (path.endsWith("search-index.json")) {
      return new Response(JSON.stringify({
        chunksBySource: {
          "الشرح الصغير للدردير على أقرب المسالك": ["search-index-dardir.json"],
          "منح الجليل شرح مختصر خليل": minahFiles
        },
        counts: { dardir: 1, minah: 19, total: 20 }
      }));
    }
    if (path.includes("search-index-minah-")) {
      minahFetches += 1;
      const index = Number(path.match(/minah-(\d+)\.json$/)?.[1] || 0);
      return new Response(JSON.stringify({ passages: [{
        id: `minah-shard-${index}`, text: minahText, reviewStatus: "pending", scholarlyReviewStatus: "pending",
        source: { work: "منح الجليل شرح مختصر خليل", author: "عليش", digitalLocator: `PageV01P${String(index).padStart(3, "0")}` }
      }] }));
    }
    return new Response(JSON.stringify({ passages: [{
      id: "dardir-first", text: dardirText, reviewStatus: "pending", scholarlyReviewStatus: "pending",
      source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير", digitalLocator: "PDF page 120" }
    }] }));
  };
  const response = await onRequestPost(ctx);
  const data = await response.json() as any;
  assert.equal(data.status, "answered");
  assert.equal(minahFetches, 19);
  assert.equal(data.sources[0].work, "الشرح الصغير للدردير على أقرب المسالك");
  assert.equal(data.sources.length, 4);
});

import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";

const origin = "https://example.test";
function request(question = "شنوا الغسل؟") {
  return new Request(origin + "/api/library-search", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: origin, "CF-Connecting-IP": "192.0.2.15" },
    body: JSON.stringify({ question })
  });
}
function env(ai?: any) {
  return {
    AI: ai || { run: async () => ({ response: "جواب تجريبي مستند إلى النتائج [1]." }) },
    ASK_RATE_LIMIT: { get: async () => null, put: async () => undefined }
  } as any;
}
const searchHtml = `<!doctype html><html><body>
<div class="result"><a rel="nofollow" class="result__a" href="https://example.org/ghusl">أحكام الغسل وشروطه</a>
<a class="result__snippet">شرح مبسط لأحكام الغسل والطهارة.</a></div>
</body></html>`;
const pageHtml = `<!doctype html><html><head><title>مختصر خليل في أحكام الغسل</title></head><body><main><p>ينقل الموقع نص مختصر خليل: قال خليل: «وواجبه نية وموالاة كالوضوء، وتفصيل أحكامه وشروطه على ما ورد في المتن».</p></main></body></html>`;

test("GET advertises open web search mode", async () => {
  const response = onRequestGet({ request: new Request(origin + "/api/library-search"), env: env() });
  const data = await response.json() as any;
  assert.equal(data.searchMode, "open-web");
  assert.equal(data.searchAvailable, true);
});

test("searches the web, reads result pages, and returns linked sources", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: any) => {
    const url = String(input);
    if (url.includes("duckduckgo.com")) return new Response(searchHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url === "https://example.org/ghusl") return new Response(pageHtml, { status: 200, headers: { "content-type": "text/html" } });
    throw new Error("Unexpected URL " + url);
  }) as any;
  let calls = 0;
  const ai = { run: async () => {
    calls++;
    return calls === 1
      ? { response: JSON.stringify({ queries: ["أحكام الغسل", "الغسل في الفقه"] }) }
      : { response: "الغسل هو تعميم البدن بالماء وفق شروطه، وتفاصيل الحكم تُراجع في المصادر [1]." };
  }};
  try {
    const response = await onRequestPost({ request: request(), env: env(ai) });
    const data = await response.json() as any;
    assert.equal(data.status, "answered_unreviewed");
    assert.match(data.answer, /\[1\]/);
    assert.ok(data.sources.length > 0);
    assert.equal(data.sources[0].url, "https://example.org/ghusl");
    assert.match(data.sources[0].snippet, /شرح مبسط/);
    assert.equal(data.searchMode, "open-web");
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("does not treat a page that merely mentions Mukhtasar Khalil as evidence", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: any) => {
    const url = String(input);
    if (url.includes("duckduckgo.com")) return new Response(searchHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url === "https://example.org/ghusl") {
      return new Response(`<!doctype html><html><head><title>ذكر مختصر خليل</title></head><body><main><p>هذا مقال تعريفي يذكر مختصر خليل بالاسم فقط، ولا ينقل نصاً منه ولا يورد عبارته.</p></main></body></html>`, { status: 200, headers: { "content-type": "text/html" } });
    }
    throw new Error("Unexpected URL " + url);
  }) as any;
  try {
    const response = await onRequestPost({ request: request(), env: env() });
    const data = await response.json() as any;
    assert.equal(data.status, "insufficient_maliki_sources");
    assert.deepEqual(data.sources, []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("removes repeated sentences from generated learner answers", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: any) => {
    const url = String(input);
    if (url.includes("duckduckgo.com")) return new Response(searchHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url === "https://example.org/ghusl") return new Response(pageHtml, { status: 200, headers: { "content-type": "text/html" } });
    throw new Error("Unexpected URL " + url);
  }) as any;
  let calls = 0;
  const ai = { run: async () => {
    calls++;
    return calls === 1
      ? { response: JSON.stringify({ queries: ["أحكام الغسل"] }) }
      : { response: "الحكم واضح في المسألة. الحكم واضح في المسألة." };
  }};
  try {
    const response = await onRequestPost({ request: request(), env: env(ai) });
    const data = await response.json() as any;
    assert.equal(data.status, "answered_unreviewed");
    assert.equal(data.answer, "الحكم واضح في المسألة.");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("falls back to Bing when DuckDuckGo is blocked", async () => {
  const originalFetch = globalThis.fetch;
  const bingHtml = `<!doctype html><ol><li class="b_algo"><h2><a href="https://example.org/ghusl">أحكام الغسل</a></h2><p>شرح أحكام الغسل في الفقه.</p></li></ol>`;
  globalThis.fetch = (async (input: any) => {
    const url = String(input);
    if (url.includes("duckduckgo.com")) return new Response("blocked", { status: 403 });
    if (url.includes("bing.com/search")) return new Response(bingHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url === "https://example.org/ghusl") return new Response(pageHtml, { status: 200, headers: { "content-type": "text/html" } });
    throw new Error("Unexpected URL " + url);
  }) as any;
  let calls = 0;
  const ai = { run: async () => {
    calls++;
    return calls === 1
      ? { response: JSON.stringify({ queries: ["أحكام الغسل"] }) }
      : { response: "الغسل له أحكام وشروط معلومة، وتفاصيلها في المصدر [1]." };
  }};
  try {
    const response = await onRequestPost({ request: request(), env: env(ai) });
    const data = await response.json() as any;
    assert.equal(data.status, "answered_unreviewed");
    assert.equal(data.sources[0].url, "https://example.org/ghusl");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("blocks camel-meat wudu answers that drift into water-purity claims", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: any) => {
    const url = String(input);
    if (url.includes("duckduckgo.com")) return new Response(searchHtml, { status: 200, headers: { "content-type": "text/html" } });
    if (url === "https://example.org/ghusl") return new Response(pageHtml, { status: 200, headers: { "content-type": "text/html" } });
    throw new Error("Unexpected URL " + url);
  }) as any;
  let calls = 0;
  const ai = { run: async () => {
    calls++;
    return calls === 1
      ? { response: JSON.stringify({ queries: ["حكم أكل لحم الإبل والوضوء"] }) }
      : { response: "حكم الوضوء من لحم الإبل هو الجواز، لأن لحم الإبل نجس والماء الذي يغسله طاهر إذا كان كثيراً." };
  }};
  try {
    const response = await onRequestPost({
      request: request("ما حكم الوضوء من أكل لحم الإبل عند المالكية؟"),
      env: env(ai)
    });
    const data = await response.json() as any;
    assert.equal(data.status, "insufficient_maliki_sources");
    assert.deepEqual(data.sources, []);
    assert.match(data.answer, /لن أعرض حكماً غير موثوق/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("does not answer from memory when both web search endpoints return no results", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response("blocked", { status: 403 })) as any;
  try {
    const response = await onRequestPost({ request: request(), env: env() });
    const data = await response.json() as any;
    assert.equal(data.status, "search_unavailable");
    assert.match(data.answer, /لم أستطع الوصول/);
    assert.deepEqual(data.sources, []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects empty questions", async () => {
  const response = await onRequestPost({ request: request("   "), env: env() });
  assert.equal(response.status, 400);
});
import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";

const index = {
  status: "search-only",
  reviewStatus: "pending",
  scholarlyReviewStatus: "pending",
  counts: { khalil: 2, minah: 1, total: 3 },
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
      id: "khalil-incidental-1",
      text: "طلاق السنة قبل الغسل أو التيمم الجائز، ولا يتعلق هذا الموضع بأحكام الغسل",
      kind: "matn",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "مختصر خليل", author: "خليل بن إسحاق", digitalLocator: "PageV01P113" }
    },
    {
      id: "khalil-wudu-topic",
      text: "فرائض الوضوء غسل الوجه واليدين ومسح الرأس وغسل الرجلين",
      kind: "matn",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "مختصر خليل", author: "خليل بن إسحاق", digitalLocator: "PageV01P018" }
    },
    {
      id: "khalil-tayammum-topic",
      text: "فصل في التيمم وأحكامه وشرائطه عند فقد الماء أو العجز عن استعماله",
      kind: "matn",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "مختصر خليل", author: "خليل بن إسحاق", digitalLocator: "PageV01P026" }
    },
    {
      id: "khalil-hayd-topic",
      text: "فصل في الحيض والنفاس وانقطاع الدم وأحكام الغسل بعد الحيض",
      kind: "matn",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "مختصر خليل", author: "خليل بن إسحاق", digitalLocator: "PageV01P030" }
    },
    {
      id: "minah-incidental-tayammum",
      text: "التيمم لا يرفع الحدث الأكبر ولا الأصغر وتلزم نية الأكبر عند التيمم المتكرر",
      kind: "commentary",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "منح الجليل شرح مختصر خليل", author: "عليش", volume: 1, digitalLocator: "PageV01P149" }
    },
    {
      id: "minah-incidental-mention",
      text: "من موجبات الغسل كذا وكذا ضمن مسألة أخرى ولا يشرح هذا الموضع أحكام الغسل",
      kind: "commentary",
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending",
      source: { work: "منح الجليل شرح مختصر خليل", author: "عليش", volume: 1, digitalLocator: "PageV01P127" }
    },
    {
      id: "minah-1",
      text: "أحكام الوضوء ومسائل المصحف. ولما فرغ من أحكام الوضوء شرع في أحكام الغسل فقال فصل في موجبات الغسل وواجباته وسننه ومندوباته وما يناسبها يجب غسل جميع ظاهر الجسد ومنه طيات البطن والسرة بسبب خروج مني من رجل أو امرأة.",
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

test("retries search-index loading after a transient asset failure", async () => {
  let calls = 0;
  const env = {
    ASSETS: {
      fetch: async () => {
        calls += 1;
        if (calls === 1) return new Response("temporarily unavailable", { status: 503 });
        return new Response(JSON.stringify(index), {
          headers: { "content-type": "application/json" }
        });
      }
    },
    ASK_RATE_LIMIT: { get: async () => null, put: async () => undefined }
  };
  const first = await onRequestGet({
    request: new Request("https://example.test/api/library-search"),
    env
  });
  const firstData = await first.json() as { searchAvailable: boolean };
  assert.equal(firstData.searchAvailable, false);

  const second = await onRequestGet({
    request: new Request("https://example.test/api/library-search"),
    env
  });
  const secondData = await second.json() as { searchAvailable: boolean };
  assert.equal(secondData.searchAvailable, true);
  assert.equal(calls, 2);
});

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
  assert.equal(data.counts.khalil, 2);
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

test("preliminary search refuses creed, tafsir and hadith questions without returning excerpts", async () => {
  for (const question of ["ما عقيدة الإمام مالك؟", "فسر لي آية الكرسي", "هل هذا الحديث صحيح؟"]) {
    const { env, request } = context();
    const scopedRequest = new Request(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify({ question })
    });
    const response = await onRequestPost({ request: scopedRequest, env });
    const data = await response.json() as { status: string; matches: unknown[] };
    assert.equal(data.status, "out_of_scope");
    assert.deepEqual(data.matches, []);
  }
});

test("a contemporary fiqh question is not mistaken for hadith studies", async () => {
  const { env, request } = context();
  const modernFiqhRequest = new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({ question: "ما حكم البيع الحديث؟" })
  });
  const response = await onRequestPost({ request: modernFiqhRequest, env });
  const data = await response.json() as { status: string };
  assert.equal(data.status, "search_only");
});

test("shortlists full-text passages for Tunisian Arabic queries", async () => {
  const { env, request } = context();
  const dialectRequest = new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({ question: "شنوة واجبات الغسل؟" })
  });
  const response = await onRequestPost({ request: dialectRequest, env });
  const data = await response.json() as { status: string; matches: Array<{ id: string }> };
  assert.equal(data.status, "search_only");
  assert.ok(data.matches.some(match => match.id === "khalil-1"));
});


test("Tunisian ghusl-obligations query matches the commentary heading with attached pronoun", async () => {
  const { env, request } = context();
  const dialectRequest = new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({ question: "شنوة واجبات الغسل؟" })
  });
  const response = await onRequestPost({ request: dialectRequest, env });
  const data = await response.json() as { matches: Array<{ id: string }> };
  assert.ok(data.matches.some(match => match.id === "minah-1"));
});

test("single-topic Tunisian questions find wudu, tayammum and menstruation chapters", async () => {
  const cases = [
    { question: "كيفاش نتوضى؟", expected: "khalil-wudu-topic" },
    { question: "وقتاش نتيمم؟", expected: "khalil-tayammum-topic" },
    { question: "شنوة نعمل بعد الحيض؟", expected: "khalil-hayd-topic" }
  ];
  for (const item of cases) {
    const { env, request } = context();
    const scoped = new Request(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify({ question: item.question })
    });
    const response = await onRequestPost({ request: scoped, env });
    const data = await response.json() as { matches: Array<{ id: string }> };
    assert.ok(data.matches.some(match => match.id === item.expected), item.question);
  }
});

test("Tunisian question about ghusl from janabah finds the ghusl section", async () => {
  const { env, request } = context();
  const scoped = new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({ question: "كيفاش نغتسل من الجنابة؟" })
  });
  const response = await onRequestPost({ request: scoped, env });
  const data = await response.json() as { matches: Array<{ id: string }> };
  assert.ok(data.matches.some(match => match.id === "minah-1"));
});

test("broad ghusl result excerpt starts at the actual ghusl chapter heading", async () => {
  const { env, request } = context();
  const broadRequest = new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({ question: "شنوا الغسل؟" })
  });
  const response = await onRequestPost({ request: broadRequest, env });
  const data = await response.json() as { matches: Array<{ id: string; excerpt: string }> };
  const commentary = data.matches.find(match => match.id === "minah-1");
  assert.ok(commentary);
  assert.ok(commentary.excerpt.startsWith("فصل في موجبات الغسل"));
  assert.ok(!commentary.excerpt.startsWith("أحكام الوضوء"));
});

test("broad Tunisian question about ghusl excludes incidental mentions", async () => {
  const { env, request } = context();
  const broadRequest = new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify({ question: "شنوا الغسل؟" })
  });
  const response = await onRequestPost({ request: broadRequest, env });
  const data = await response.json() as { status: string; matches: Array<{ id: string; excerpt: string }> };
  assert.equal(data.status, "search_only");
  assert.ok(data.matches.some(match => match.id === "khalil-1"));
  assert.ok(data.matches.every(match => ![
    "khalil-incidental-1",
    "minah-incidental-tayammum",
    "minah-incidental-mention"
  ].includes(match.id)));
});

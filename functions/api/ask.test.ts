import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./ask";

type TestPassage = {
  id: string;
  text: string;
  kind: "matn" | "commentary" | "teaching";
  reviewStatus: "verified" | "pending";
  scholarlyReviewStatus: "approved" | "pending";
  source: {
    work: string;
    author: string;
    volume?: number;
    printedPage?: number;
    digitalLocator?: string;
    section?: string;
  };
  topics?: string[];
  keywords?: string[];
};

const khalil: TestPassage = {
  id: "khalil-ghusl-obligations-openiti-0767",
  text: "وواجبه نية وموالاة كالوضوء وإن نوت الحيض والجنابة أو أحدهما ناسية للآخر أو نوى الجنابة والجمعة أو نيابة عن الجمعة حصلا وإن نسي الجنابة أو قصد نيابة عنها انتفيا1 وتخليل شعر وضغث مضفوره لانقضه ودلك ولو بعد الماء أو بخرقة أو استنابة وإن تعذر سقط.",
  kind: "matn",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: {
    work: "مختصر خليل",
    author: "خليل بن إسحاق الجندي",
    digitalLocator: "PageV01P022–PageV01P023",
    section: "فصل في أحكام الغسل"
  },
  topics: ["الغسل", "واجبات الغسل", "فرائض الغسل", "النية", "الموالاة", "تخليل الشعر", "الدلك"],
  keywords: ["فرائض", "فرض", "واجب", "واجبات"]
};

const minah: TestPassage = {
  id: "minah-ghusl-obligations-openiti-0767",
  text: "ولما فرغ من موجبات الغسل شرع في واجباته فقال وواجبه أي الغسل والمفرد المضاف للضمير من صيغ العام فصح الإخبار بقوله نية وموالاة ك نية وموالاة الوضوء في كيفية النية وزمنها وسائر أحكامها بنية رفع الحدث الأكبر أو استباحة ممنوعة أو أداء فرضه وكونها عند أول مفعول وعدم ضرر إخراج بعض المستباحات أو نسيان موجب لا إخراجه",
  kind: "commentary",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: {
    work: "منح الجليل شرح مختصر خليل",
    author: "محمد عليش",
    digitalLocator: "PageV01P124–PageV01P125",
    section: "شرح واجبات الغسل"
  },
  topics: ["الغسل", "واجبات الغسل", "فرائض الغسل", "النية", "الموالاة"],
  keywords: ["فرائض", "فرض", "واجب", "واجبات"]
};

function environment(
  passages: TestPassage[],
  options: { ready?: boolean; enabled?: boolean; aiResponse?: string; chatCompletion?: boolean } = {}
) {
  let aiCalls = 0;
  let modelInput: Record<string, unknown> | null = null;
  const env = {
    PUBLIC_ASK_ENABLED: options.enabled === false ? "false" : "true",
    AI: {
      run: async (_model: string, input: Record<string, unknown>) => {
        aiCalls += 1;
        modelInput = input;
        const answer = options.aiResponse ?? (
          "النية والموالاة من واجبات الغسل، كما يذكر المتن المعتمد."
        );
        return options.chatCompletion
          ? { choices: [{ message: { content: answer } }] }
          : { response: answer };
      }
    },
    ASSETS: {
      fetch: async () => new Response(JSON.stringify({
        status: options.ready === false ? "not-ready" : "ready",
        passages
      }), { headers: { "content-type": "application/json" } })
    },
    ASK_RATE_LIMIT: {
      get: async () => null,
      put: async () => undefined
    }
  };
  return { env, getAiCalls: () => aiCalls, getModelInput: () => modelInput };
}

function postRequest(question = "ما فرائض الغسل؟") {
  return new Request("https://example.test/api/ask", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Origin": "https://example.test",
      "CF-Connecting-IP": "192.0.2.10"
    },
    body: JSON.stringify({ question })
  });
}

test("readiness remains false when public answering is disabled", async () => {
  const { env } = environment([khalil, minah], { enabled: false });
  const response = await onRequestGet({
    request: new Request("https://example.test/api/ask"),
    env
  });
  const data = await response.json() as { ready: boolean };
  assert.equal(data.ready, false);
});

test("explicit creed, tafsir and hadith questions are outside this fiqh icon", async () => {
  for (const question of ["ما عقيدة الإمام مالك؟", "فسّر لي آية الكرسي", "هل هذا الحديث صحيح؟", "ما حكم هذه المسألة عند المذهب الحنفي؟"]) {
    const { env, getAiCalls } = environment([khalil, minah]);
    const response = await onRequestPost({ request: postRequest(question), env });
    const data = await response.json() as { status: string; answer: string };
    assert.equal(response.status, 200);
    assert.equal(data.status, "out_of_scope");
    assert.match(data.answer, /فقه العبادات والمعاملات/);
    assert.equal(getAiCalls(), 0);
  }
});

test("pending or not-ready corpus never invokes the model", async () => {
  const pendingKhalil = { ...khalil, reviewStatus: "pending" as const };
  const pendingMinah = { ...minah, reviewStatus: "pending" as const };
  const { env, getAiCalls } = environment([pendingKhalil, pendingMinah], { ready: false });
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(response.status, 200);
  assert.equal(data.status, "insufficient_sources");
  assert.equal(getAiCalls(), 0);
});

test("a passage without scholarly approval never reaches the model", async () => {
  const unreviewedCommentary = { ...minah, scholarlyReviewStatus: "pending" as const };
  const pendingKhalil = { ...khalil, scholarlyReviewStatus: "pending" as const };
  const { env, getAiCalls } = environment([pendingKhalil, unreviewedCommentary]);
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(response.status, 200);
  assert.equal(data.status, "insufficient_sources");
  assert.equal(getAiCalls(), 0);
});

test("a verified answer returns a learner-friendly paraphrase and short source list only", async () => {
  const { env, getAiCalls } = environment([khalil, minah]);
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string; answer: string; sources: Array<{ work: string }> };
  assert.equal(response.status, 200);
  assert.equal(data.status, "answered");
  assert.ok(data.answer.includes("النية والموالاة"));
  assert.equal(data.answer.includes(khalil.text), false);
  assert.equal(data.answer.includes(minah.text), false);
  assert.equal(data.sources.length, 2);
  assert.equal(data.sources[0].work, "مختصر خليل");
  assert.equal(data.sources[1].work, "منح الجليل شرح مختصر خليل");
  assert.equal(getAiCalls(), 1);
});
test("answer payload contains explanation and references, not digital source excerpts", async () => {
  const { env } = environment([khalil, minah], { aiResponse: "النية هي قصد رفع الحدث الأكبر بالقلب عند بداية الغسل. والموالاة هي متابعة غسل البدن دون فصل طويل." });
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string; answer: string; sources: Array<{ work: string }> };
  assert.equal(data.status, "answered");
  assert.ok(data.answer.length < 500);
  assert.equal(data.answer.includes("PageV"), false);
  assert.equal(data.answer.includes(khalil.text), false);
  assert.equal(data.sources.length, 2);
});
test("answer references list each approved book once even when several passages match", async () => {
  const secondKhalilPassage: TestPassage = { ...khalil, id: "khalil-ghusl-second-passage" };
  const { env } = environment([khalil, secondKhalilPassage, minah]);
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string; sources: Array<{ work: string }> };
  assert.equal(data.status, "answered");
  assert.deepEqual(data.sources.map(source => source.work), [
    "مختصر خليل",
    "منح الجليل شرح مختصر خليل"
  ]);
});

test("foreign origins are rejected before reading the corpus", async () => {
  const { env } = environment([khalil, minah]);
  const response = await onRequestPost({
    request: new Request("https://example.test/api/ask", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Origin": "https://attacker.invalid",
        "CF-Connecting-IP": "192.0.2.11"
      },
      body: JSON.stringify({ question: "ما فرائض الغسل؟" })
    }),
    env
  });
  assert.equal(response.status, 403);
});

test("third-party books are excluded from the model retrieval context", async () => {
  const thirdParty: TestPassage = {
    ...khalil,
    id: "third-party-ghusl",
    text: "هذا نص تجريبي من كتاب ثالث عن فرائض الغسل والنية",
    source: { work: "أسهل المسالك في مذهب الإمام مالك", author: "مصدر مستبعد" }
  };
  const { env, getModelInput } = environment([khalil, minah, thirdParty]);
  await onRequestPost({ request: postRequest(), env });
  assert.equal(JSON.stringify(getModelInput()).includes("أسهل المسالك"), false);
});

test("a verified passage without a usable locator does not count toward readiness", async () => {
  const unlocated: TestPassage = {
    ...khalil,
    source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" }
  };
  const unlocatedMinah: TestPassage = { ...minah, source: { work: minah.source.work, author: minah.source.author } };
  const { env, getAiCalls } = environment([unlocated, unlocatedMinah]);
  const readiness = await onRequestGet({
    request: new Request("https://example.test/api/ask"),
    env
  });
  const readyData = await readiness.json() as { ready: boolean };
  assert.equal(readyData.ready, false);

  const response = await onRequestPost({ request: postRequest(), env });
  const answerData = await response.json() as { status: string };
  assert.equal(answerData.status, "insufficient_sources");
  assert.equal(getAiCalls(), 0);
});

test("unlocated passages cannot be quoted even when both books are otherwise covered", async () => {
  const unlocatedRelevant: TestPassage = {
    ...khalil,
    source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" }
  };
  const locatedButUnrelated: TestPassage = {
    ...khalil,
    id: "khalil-other-topic",
    text: "باب في أحكام البيع والشراء",
    source: {
      work: "مختصر خليل",
      author: "خليل بن إسحاق الجندي",
      digitalLocator: "PageV01P030",
      section: "فصل البيع"
    },
    topics: ["البيع"],
    keywords: ["بيع", "شراء"]
  };
  const unlocatedMinah: TestPassage = { ...minah, source: { work: minah.source.work, author: minah.source.author } };
  const { env } = environment([unlocatedRelevant, locatedButUnrelated, unlocatedMinah]);
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(data.status, "insufficient_sources");
});

test("public feature flag blocks POST even with a fully verified corpus", async () => {
  const { env, getAiCalls } = environment([khalil, minah], { enabled: false });
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(data.status, "insufficient_sources");
  assert.equal(getAiCalls(), 0);
});

test("missing Workers AI binding returns unavailable without a paid fallback", async () => {
  const { env, getAiCalls } = environment([khalil, minah]);
  const response = await onRequestPost({
    request: postRequest(),
    env: { ...env, AI: undefined }
  });
  assert.equal(response.status, 503);
  assert.equal(getAiCalls(), 0);
});

test("teaching paraphrases cannot satisfy source coverage or be quoted", async () => {
  const teaching: TestPassage = {
    ...khalil,
    id: "khalil-teaching-summary",
    kind: "teaching",
    reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
    text: "تلخيص تعليمي: النية والموالاة من واجبات الغسل",
    source: {
      work: "مختصر خليل",
      author: "خليل بن إسحاق الجندي",
      digitalLocator: "PageV01P022",
      section: "فصل الغسل"
    }
  };
  const { env, getAiCalls } = environment([teaching]);
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(data.status, "insufficient_sources");
  assert.equal(getAiCalls(), 0);
});

test("parses the actual Workers AI chat completion response and privacy settings", async () => {
  const { env, getModelInput } = environment([khalil, minah], { chatCompletion: true });
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(data.status, "answered");
  const input = getModelInput() as { store?: boolean; max_completion_tokens?: number };
  assert.equal(input.store, false);
  assert.equal(input.max_completion_tokens, 1400);
});

test("missing KV rate-limit binding fails closed before model inference", async () => {
  const { env, getAiCalls } = environment([khalil, minah]);
  const response = await onRequestPost({
    request: postRequest(),
    env: { ...env, ASK_RATE_LIMIT: undefined }
  });
  assert.equal(response.status, 503);
  assert.equal(getAiCalls(), 0);
});

test("one approved book can support a question when it contains relevant evidence", async () => {
  const { env, getAiCalls } = environment([khalil]);
  const readiness = await onRequestGet({
    request: new Request("https://example.test/api/ask"),
    env
  });
  const readyData = await readiness.json() as { ready: boolean; approvedSourcesCovered: number };
  assert.equal(readyData.ready, true);
  assert.equal(readyData.approvedSourcesCovered, 1);

  const response = await onRequestPost({ request: postRequest(), env });
  const answerData = await response.json() as { status: string };
  assert.equal(answerData.status, "answered");
  assert.equal(getAiCalls(), 1);
});

test("does not answer when the approved passages do not match the question", async () => {
  const unrelatedMinah: TestPassage = {
    ...minah,
    id: "minah-unrelated",
    text: "باب في أحكام البيوع",
    topics: ["البيع"],
    keywords: ["بيع", "شراء"],
    learnerExplanation: undefined
  };
  const unrelatedKhalil: TestPassage = { ...khalil, id: "khalil-unrelated", text: "باب في أحكام البيوع", topics: ["البيع"], keywords: ["بيع", "شراء"] };
  const { env, getAiCalls } = environment([unrelatedKhalil, unrelatedMinah]);
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(data.status, "insufficient_sources");
  assert.equal(getAiCalls(), 0);
});

test("readiness ignores approved passages from books outside the two allowed references", async () => {
  const thirdParty: TestPassage = {
    ...khalil,
    id: "third-party-approved",
    source: {
      work: "أسهل المسالك في مذهب الإمام مالك",
      author: "مصدر مستبعد",
      digitalLocator: "PageV01P001"
    }
  };
  const { env } = environment([thirdParty]);
  const response = await onRequestGet({
    request: new Request("https://example.test/api/ask"),
    env
  });
  const data = await response.json() as { ready: boolean; verifiedPassages: number; approvedSourcesCovered: number };
  assert.equal(data.ready, false);
  assert.equal(data.verifiedPassages, 0);
  assert.equal(data.approvedSourcesCovered, 0);
});

test("malformed source metadata is ignored without crashing or invoking AI", async () => {
  const malformed = {
    ...khalil,
    id: "malformed-source",
    source: undefined
  } as unknown as TestPassage;
  const { env, getAiCalls } = environment([malformed]);
  const response = await onRequestPost({ request: postRequest(), env });
  const data = await response.json() as { status: string };
  assert.equal(response.status, 200);
  assert.equal(data.status, "insufficient_sources");
  assert.equal(getAiCalls(), 0);
});

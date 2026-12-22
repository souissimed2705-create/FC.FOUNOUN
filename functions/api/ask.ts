import { validateFiqhAnswer } from "./answer-contract";
import { retrieveArabicPassages } from "./arabic-search";
interface FiqhPassage {
  id: string;
  text: string;
  kind: "matn" | "commentary" | "teaching";
  reviewStatus: "verified" | "pending";
  scholarlyReviewStatus: "approved" | "pending";
  source: {
    work: string;
    author: string;
    volume?: string | number;
    printedPage?: string | number;
    digitalLocator?: string;
    section?: string;
    edition?: string;
    url?: string;
  };
  topics?: string[];
  keywords?: string[];
  learnerExplanation?: string;
}
interface Corpus { status: string; passages: FiqhPassage[] }
interface Env {
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
  ASSETS: { fetch(request: Request): Promise<Response> };
  ALLOWED_ORIGINS?: string;
  PUBLIC_ASK_ENABLED?: string;
  ASK_RATE_LIMIT?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}
interface Context { request: Request; env: Env }

const MODEL = "@cf/zai-org/glm-4.7-flash";
const MAX_QUESTION_CHARS = 1200;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const REQUIRED_WORKS = ["مختصر خليل", "منح الجليل شرح مختصر خليل"] as const;

function json(data: unknown, status: number, origin: string | null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "vary": "Origin",
    "x-content-type-options": "nosniff"
  });
  if (origin) {
    headers.set("access-control-allow-origin", origin);
    headers.set("access-control-allow-methods", "POST, OPTIONS");
    headers.set("access-control-allow-headers", "Content-Type");
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return new URL(request.url).origin;
  const own = new URL(request.url).origin;
  const allow = new Set([own, ...(env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean)]);
  return allow.has(origin) ? origin : null;
}


async function rateLimit(request: Request, env: Env) {
  if (!env.ASK_RATE_LIMIT) throw new Error("rate limit binding missing");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const hash = Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
  const bucket = Math.floor(Date.now() / WINDOW_MS);
  const key = "ask-rate:" + hash + ":" + bucket;
  const count = Number(await env.ASK_RATE_LIMIT.get(key) || "0");
  if (count >= MAX_PER_WINDOW) return false;
  await env.ASK_RATE_LIMIT.put(key, String(count + 1), { expirationTtl: 120 });
  return true;
}

async function loadCorpus(request: Request, env: Env): Promise<Corpus | null> {
  try {
    const url = new URL("/fiqh-library/verified-passages.json", request.url);
    const response = await env.ASSETS.fetch(new Request(url));
    if (!response.ok) return null;
    return await response.json() as Corpus;
  } catch {
    return null;
  }
}

function getVerifiedPassages(corpus: Corpus | null) {
  return corpus?.passages?.filter(p =>
    p.reviewStatus === "verified" && p.scholarlyReviewStatus === "approved" && p.kind !== "teaching" && p.text?.trim() && p.source?.work && p.source?.author &&
    (p.source.printedPage || p.source.digitalLocator || p.source.section)
  ) || [];
}
function hasBothApprovedSources(passages: FiqhPassage[]) {
  const verifiedWorks = new Set(passages.map(p => p.source.work));
  return REQUIRED_WORKS.every(work => verifiedWorks.has(work));
}

function getApprovedPassages(passages: FiqhPassage[]) {
  return passages.filter(p =>
    p.reviewStatus === "verified" &&
    p.scholarlyReviewStatus === "approved" &&
    REQUIRED_WORKS.some(work => work === p.source.work) &&
    p.kind !== "teaching" && p.text?.trim() &&
    p.source?.work && p.source?.author &&
    (p.source.printedPage || p.source.digitalLocator || p.source.section)
  );
}

export const onRequestOptions = ({ request, env }: Context) => {
  const origin = allowedOrigin(request, env);
  if (!origin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "vary": "Origin"
    }
  });
};

export const onRequestGet = async ({ request, env }: Context) => {
  const origin = allowedOrigin(request, env);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403, null);
  const corpus = await loadCorpus(request, env);
  const verified = getVerifiedPassages(corpus);
  const coveredSources = REQUIRED_WORKS.filter(work =>
    verified.some(p => p.source.work === work)
  );
  const ready = env.PUBLIC_ASK_ENABLED === "true" &&
    corpus?.status === "ready" && verified.length > 0 && hasBothApprovedSources(verified) &&
    Boolean(env.AI) && Boolean(env.ASK_RATE_LIMIT);
  return json({
    ready,
    status: ready ? "ready" : "preparing",
    message: ready ? "الخدمة متاحة" : "يجري استكمال المكتبة العلمية والتهيئة التقنية قبل إتاحة الإجابة.",
    verifiedPassages: verified.length,
    approvedSourcesCovered: coveredSources.length,
    approvedSourcesRequired: REQUIRED_WORKS.length
  }, 200, origin);
};

export const onRequestPost = async ({ request, env }: Context) => {
  const origin = allowedOrigin(request, env);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403, null);
  if (!env.ASK_RATE_LIMIT)
    return json({ error: "RATE_LIMIT_NOT_CONFIGURED", message: "حماية عدد الطلبات لم تكتمل بعد." }, 503, origin);

  let allowed = false;
  try {
    allowed = await rateLimit(request, env);
  } catch {
    return json({ error: "RATE_LIMIT_UNAVAILABLE", message: "حماية الطلبات غير متاحة مؤقتاً؛ لم يتم إرسال السؤال إلى الذكاء." }, 503, origin);
  }
  if (!allowed)
    return json({ error: "RATE_LIMITED", message: "تجاوزت عدد المحاولات المؤقتة. حاول بعد قليل." }, 429, origin);

  if (!request.headers.get("content-type")?.includes("application/json"))
    return json({ error: "JSON_REQUIRED" }, 415, origin);

  let body: { question?: unknown };
  try {
    body = await request.json() as { question?: unknown };
  } catch {
    return json({ error: "INVALID_JSON" }, 400, origin);
  }
  if (typeof body.question !== "string" || !body.question.trim())
    return json({ error: "QUESTION_REQUIRED", message: "اكتب سؤالك أولاً." }, 400, origin);

  const question = body.question.trim();
  if (question.length > MAX_QUESTION_CHARS)
    return json({ error: "QUESTION_TOO_LONG", message: "الحد الأقصى للسؤال 1200 حرف." }, 413, origin);

  const corpus = await loadCorpus(request, env);
  if (!corpus)
    return json({ error: "LIBRARY_UNAVAILABLE", message: "تعذر الوصول إلى مكتبة المراجع حالياً." }, 503, origin);

  const allVerifiedPassages = getVerifiedPassages(corpus);
  const approvedPassages = getApprovedPassages(Array.isArray(corpus.passages) ? corpus.passages : []);
  let matches = retrieveArabicPassages(question, approvedPassages);
  // Reliable topic fallback: natural Arabic question phrasing may not share
  // enough surface tokens with a verified classical heading. When the user
  // explicitly asks about ghusl obligations, retrieve only reviewed passages
  // tagged for that exact subject rather than returning a false "no sources".
  if (matches.length === 0) {
    const normalizedQuestion = question.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي");
    const asksGhuslObligations =
      /غسل/.test(normalizedQuestion) &&
      /(واجب|فرض|فرائض|موجبات)/.test(normalizedQuestion);
    if (asksGhuslObligations) {
      matches = approvedPassages
        .filter(p => p.reviewStatus === "verified" && p.scholarlyReviewStatus === "approved" &&
          (p.topics || []).some(topic => /واجبات الغسل|فرائض الغسل|الغسل/.test(topic)) &&
          /غسل/.test(p.text))
        .map(p => ({ passage: p, score: 1, matchedTerms: ["موضوع واجبات الغسل"] }))
        .slice(0, 5);
    }
  }
  if (env.PUBLIC_ASK_ENABLED !== "true" || corpus.status !== "ready" ||
      !hasBothApprovedSources(allVerifiedPassages) || matches.length === 0 ||
      !hasBothApprovedSources(matches.map(match => match.passage))) {
    return json({
      status: "insufficient_sources",
      answer: "لم أجد في النصوص الموثقة المتاحة مادة كافية للإجابة عن هذه المسألة. المكتبة العلمية ما زالت قيد الاستكمال، ولا أريد أن أنسب إلى المذهب المالكي حكماً بلا سند.",
      sources: []
    }, 200, origin);
  }
  if (!env.AI)
    return json({ error: "AI_BINDING_MISSING", message: "خدمة الذكاء غير مهيأة في بيئة النشر." }, 503, origin);

  const context = matches.map(({ passage: p }, i) =>
    "[" + (i + 1) + "] " + p.source.work + " — " + p.source.author +
    (p.source.volume ? "، جـ " + p.source.volume : "") +
    (p.source.printedPage ? "، ص " + p.source.printedPage : "") +
    (p.source.digitalLocator ? "، موضع الشاهد الرقمي: " + p.source.digitalLocator : "") +
    (p.source.section ? "، " + p.source.section : "") +
    "\nنوع النص: " + p.kind + "\nالنص الأصلي كما في الشاهد: " + p.text
  ).join("\n\n");

  try {
    const primaryMatch =
      matches.find(({ passage: p }) => p.source.work === "مختصر خليل") || matches[0];
    const curatedExplanation =
      primaryMatch.passage.learnerExplanation?.trim() ||
      matches.find(({ passage: p }) => p.learnerExplanation?.trim())?.passage.learnerExplanation?.trim();
    let simpleAnswer = curatedExplanation || "";
    if (!simpleAnswer) {
      const result = await env.AI.run(MODEL, {
        messages: [
          {
            role: "system",
            content: "أنت معلّم يشرح الفقه المالكي لقارئ مبتدئ. اكتب جواباً عربياً واضحاً جداً وسهل القراءة، في فقرات قصيرة ونقاط مرتبة عند الحاجة، وبشرح كافٍ لا يقل عن التفصيل اللازم لفهم العمل. تجنب الألفاظ الفقهية القديمة أو الغريبة مثل الموالاة والتخليل والاستنابة دون شرح معناها فوراً بكلمات يومية بسيطة. اشرح للقارئ ماذا يفعل عملياً، وفسّر كل مصطلح صعب بمثال واضح إذا كان المثال مستفاداً من النص. اعتمد حصراً على المقاطع المرجعية المرفقة، ولا تضف حكماً أو تفصيلاً غير موجود فيها. إذا كان في النص أمر مثل الدلك أو تخليل الشعر أو حكم الضفائر، فاشرحه بلغة بسيطة ولا تسقطه. بيّن رتبة الحكم فقط إذا صرّح بها النص. لا تكتب نصاً متكلّفاً أو مختصراً اختصاراً يخل بالفهم. لا تذكر أرقام أجزاء أو صفحات أو رموزاً أجنبية. لا تذكر اسم المرجع في الجواب المبسط لأن التطبيق سيضيفه منفصلاً. إذا لم تكف المقاطع لتحديد جواب صحيح فقل بوضوح إن النصوص المتاحة لا تكفي، ولا تخمّن."
          },
          {
            role: "user",
            content: "السؤال: " + question + "\n\nالمقاطع الموثقة المتاحة:\n" + context
          }
        ],
        max_completion_tokens: 900,
        temperature: 0.1,
        reasoning_effort: null,
        chat_template_kwargs: { enable_thinking: false },
        store: false
      }) as {
        response?: string;
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const rawAnswer = typeof result?.choices?.[0]?.message?.content === "string"
        ? result.choices[0].message.content
        : result?.response;
      simpleAnswer = typeof rawAnswer === "string" ? rawAnswer.trim() : "";
    }
    if (!simpleAnswer || simpleAnswer.length > 500) {
      return json({
        status: "insufficient_sources",
        answer: "لم تكفِ المقاطع الموثقة المتاحة لصياغة جواب مبسّط منضبط عن هذه المسألة.",
        sources: []
      }, 200, origin);
    }

    const citedMatches = REQUIRED_WORKS.map(work =>
      matches.find(({ passage }) => passage.source.work === work)
    );
    const exactMatches = citedMatches.filter(
      (match): match is (typeof matches)[number] => Boolean(match)
    );
    if (exactMatches.length !== REQUIRED_WORKS.length) {
      return json({
        status: "insufficient_sources",
        answer: "لم تتوفر نصوص موثقة من المرجعين معاً لهذه المسألة؛ لذلك لن أنسب إليها حكماً.",
        sources: []
      }, 200, origin);
    }
    const quoteSection = exactMatches.map(({ passage }) =>
      passage.source.work + "\n" + passage.text
    ).join("\n\n");
    const citedSources = exactMatches.map(({ passage }) => ({
      work: passage.source.work,
      author: passage.source.author,
      volume: passage.source.volume ?? null,
      printedPage: passage.source.printedPage ?? null,
      digitalLocator: passage.source.digitalLocator ?? null,
      section: passage.source.section ?? null,
      edition: passage.source.edition ?? null,
      url: passage.source.url ?? null,
      kind: passage.kind
    }));
    const referenceSection = citedSources.map(source => [
      source.work,
      source.author,
      source.volume != null ? "جـ " + source.volume : null,
      source.printedPage != null ? "ص " + source.printedPage : null,
      source.digitalLocator ? "موضع الشاهد الرقمي " + source.digitalLocator : null,
      source.section ? "الباب/المسألة: " + source.section : null,
      source.edition ? "الطبعة: " + source.edition : null
    ].filter(Boolean).join("، ")).join("\n");
    const answer = [
      "الجواب المبسّط",
      simpleAnswer,
      "النص من المرجع الفقهي",
      quoteSection,
      "المرجع",
      referenceSection
    ].join("\n");
    const validation = validateFiqhAnswer(answer, exactMatches);
    if (!validation.valid) {
      return json({
        status: "insufficient_sources",
        answer: "تعذر التحقق من مطابقة النصوص والإحالات للمرجعين؛ لم أعرض جواباً غير موثق.",
        sources: []
      }, 200, origin);
    }
    return json({
      status: "answered",
      answer,
      sources: citedSources
    }, 200, origin);
  } catch {
    return json({ error: "AI_TEMPORARILY_UNAVAILABLE", message: "تعذر توليد الجواب حالياً. لم يتم تحويل السؤال إلى خدمة مدفوعة." }, 503, origin);
  }
};

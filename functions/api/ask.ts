import { validateFiqhAnswer } from "./answer-contract";
import { normalizeArabic, retrieveArabicPassages } from "./arabic-search";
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
const ALLOWED_WORKS = new Set(["مختصر خليل", "منح الجليل شرح مختصر خليل"]);
const MAX_QUESTION_CHARS = 1200;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;

function isOutsideFiqhScope(question: string): boolean {
  const q = normalizeArabic(question);
  const outsidePatterns = [
    /(?:عقيده|عقائد|توحيد|اسماء الله|صفات الله|ايمان بالله|القضاء والقدر)/,
    /(?:تفسير|فسر|معني الايه|اسباب النزول|علوم القران|تجويد)/,
    /(?:علم|صحه|صحيح|ضعيف|تخريج|شرح|متن|سند|رواه|نص) (?:ال)?حديث|حديث (?:نبوي|صحيح|ضعيف|شريف)|رواه البخاري|رواه مسلم/,
    /(?:حنفي|حنفية|شافعي|شافعية|حنبلي|حنبلية|ظاهري|ظاهرية|المذاهب الاربعه|الفقه المقارن)/
  ];
  return outsidePatterns.some(pattern => pattern.test(q));
}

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
    p.reviewStatus === "verified" &&
    p.scholarlyReviewStatus === "approved" &&
    ALLOWED_WORKS.has(p.source?.work ?? "") &&
    p.kind !== "teaching" &&
    p.text?.trim() &&
    p.source?.author &&
    (p.source.printedPage || p.source.digitalLocator || p.source.section)
  ) || [];
}
function getApprovedPassages(passages: FiqhPassage[]) {
  return passages.filter(p =>
    p.reviewStatus === "verified" &&
    p.scholarlyReviewStatus === "approved" &&
    ALLOWED_WORKS.has(p.source?.work) &&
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
  const coveredSources = [...new Set(verified.map(p => p.source.work))];
  const ready = env.PUBLIC_ASK_ENABLED === "true" && verified.length > 0 &&
    Boolean(env.AI) && Boolean(env.ASK_RATE_LIMIT);
  return json({
    ready,
    status: ready ? (verified.length > 0 ? "partially_ready" : "preparing") : "preparing",
    message: ready ? "الإجابة متاحة في الموضوعات التي اجتازت شواهدها المراجعة العلمية؛ بقية الموضوعات قيد الاستكمال." : "لا توجد بعد شواهد اجتازت المراجعة العلمية، أو أن التهيئة التقنية لم تكتمل.",
    verifiedPassages: verified.length,
    approvedSourcesCovered: coveredSources.length,
    approvedSourcesRequired: 1,
    answeringMode: "topic-based"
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
  if (isOutsideFiqhScope(question)) {
    return json({
      status: "out_of_scope",
      answer: "هذه الأيقونة مخصّصة لفقه العبادات والمعاملات على المذهب المالكي، بالرجوع إلى مختصر خليل ومنح الجليل شرح مختصر خليل. لا تجيب عن العقيدة أو التفسير أو الحديث أو المذاهب الأخرى.",
      sources: []
    }, 200, origin);
  }
  if (question.length > MAX_QUESTION_CHARS)
    return json({ error: "QUESTION_TOO_LONG", message: "الحد الأقصى للسؤال 1200 حرف." }, 413, origin);

  const corpus = await loadCorpus(request, env);
  if (!corpus)
    return json({ error: "LIBRARY_UNAVAILABLE", message: "تعذر الوصول إلى مكتبة المراجع حالياً." }, 503, origin);

  const approvedPassages = getApprovedPassages(Array.isArray(corpus.passages) ? corpus.passages : []);
  const matches = retrieveArabicPassages(question, approvedPassages);
  if (env.PUBLIC_ASK_ENABLED !== "true" || matches.length === 0) {
    return json({
      status: "insufficient_sources",
      answer: "لم أعثر على شواهد اجتازت المراجعة العلمية وتتناول سؤالك مباشرة في المرجعين المتاحين. قد تكون المسألة خارج نطاقهما أو أن مقاطعها ما زالت قيد المراجعة؛ لذلك لا أقدّم حكماً بلا سند.",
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
    const result = await env.AI.run(MODEL, {
      messages: [
        {
          role: "system",
          content: "أنت معلّم يشرح فقه العبادات والمعاملات على المذهب المالكي بلغة عربية معاصرة سهلة. لا تجب إلا عن المسائل الفقهية الداخلة في هذين البابين، ولا تجب عن العقيدة أو التفسير أو الحديث أو أي مذهب آخر. أجب عن السؤال المحدد فقط، ونظّم الجواب بعناوين قصيرة وفقرات واضحة وخطوات عملية عند الحاجة. استخرج المسائل من جميع الشواهد المرفقة وقارن بين متن مختصر خليل وشرح منح الجليل إذا حضرا، واشرح المصطلحات القديمة ولا تنقل النصوص حرفياً. لا تضف حكماً أو استثناء أو مثالاً لا يسنده النص. لا تفترض أن كل سؤال عن الغسل أو الوضوء؛ تعامل مع موضوع السؤال كما تدل عليه الشواهد. إذا كانت الشواهد لا تجيب عن السؤال بوضوح فصرّح بعدم كفايتها ولا تخمّن. لا تذكر أرقام الصفحات أو رموز المواضع في متن الجواب؛ ستعرض المراجع منفصلة."
        },
        {
          role: "user",
          content: "السؤال: " + question + "\n\nالشواهد الموثقة ذات الصلة من المرجعين:\n" + context
        }
      ],
      max_completion_tokens: 1400,
      temperature: 0.1,
      reasoning_effort: null,
      chat_template_kwargs: { enable_thinking: false },
      store: false
    }) as { response?: string; choices?: Array<{ message?: { content?: string | null } }> };
    const rawAnswer = typeof result?.choices?.[0]?.message?.content === "string"
      ? result.choices[0].message.content : result?.response;
    const simpleAnswer = typeof rawAnswer === "string" ? rawAnswer.trim() : "";
    if (!simpleAnswer || simpleAnswer.length > 5000) {
      return json({
        status: "insufficient_sources",
        answer: "لم تكفِ المقاطع الموثقة المتاحة لصياغة جواب مبسّط منضبط عن هذه المسألة.",
        sources: []
      }, 200, origin);
    }

    const exactMatches = matches;
    const citedSources = exactMatches
      .filter(({ passage }, index, all) =>
        all.findIndex(({ passage: candidate }) => candidate.source.work === passage.source.work) === index
      )
      .map(({ passage }) => ({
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
    const validation = validateFiqhAnswer(simpleAnswer, exactMatches);
    if (!validation.valid) {
      return json({ status: "insufficient_sources", answer: "تعذر التحقق من أن الشرح مستند إلى الشواهد المعتمدة؛ لم أعرض جواباً غير موثق.", sources: [] }, 200, origin);
    }
    return json({ status: "answered", answer: simpleAnswer, sources: citedSources });
  } catch {
    return json({ error: "AI_TEMPORARILY_UNAVAILABLE", message: "تعذر توليد الجواب حالياً. لم يتم تحويل السؤال إلى خدمة مدفوعة." }, 503, origin);
  }
};

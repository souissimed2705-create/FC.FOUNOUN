interface FiqhPassage {
  id: string;
  text: string;
  kind: "matn" | "commentary" | "teaching";
  reviewStatus: "verified" | "pending";
  source: {
    work: string;
    author: string;
    volume?: string | number;
    printedPage?: string | number;
    section?: string;
    edition?: string;
    url?: string;
  };
  topics?: string[];
  keywords?: string[];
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

function normalize(s: string) {
  return s.toLocaleLowerCase("ar")
    .replace(/[\u064B-\u065F\u0670ـ]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function tokens(s: string) {
  return normalize(s).split(" ").filter(x => x.length > 1);
}

function retrieve(question: string, passages: FiqhPassage[]) {
  const q = new Set(tokens(question));
  return passages
    .filter(p => p.reviewStatus === "verified" && p.text?.trim() && p.source?.work && p.source?.author)
    .map(p => {
      const hay = new Set(tokens([p.text, ...(p.topics || []), ...(p.keywords || [])].join(" ")));
      let score = 0;
      for (const token of q) if (hay.has(token)) score += 1;
      return { passage: p, score };
    })
    .filter(x => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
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
    p.reviewStatus === "verified" && p.text?.trim() && p.source?.work && p.source?.author
  ) || [];
}
function hasBothApprovedSources(passages: FiqhPassage[]) {
  const verifiedWorks = new Set(passages.map(p => p.source.work));
  return REQUIRED_WORKS.every(work => verifiedWorks.has(work));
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
  const matches = retrieve(question, Array.isArray(corpus.passages) ? corpus.passages : []);
  if (env.PUBLIC_ASK_ENABLED !== "true" || corpus.status !== "ready" ||
      !hasBothApprovedSources(allVerifiedPassages) || matches.length === 0) {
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
    (p.source.section ? "، " + p.source.section : "") +
    "\nنوع النص: " + p.kind + "\nالنص الأصلي كما في الشاهد: " + p.text
  ).join("\n\n");

  try {
    const result = await env.AI.run(MODEL, {
      messages: [
        {
          role: "system",
          content: "أنت مساعد تعليمي يشرح الفقه المالكي بلغة عربية سهلة. أجب حصراً من المقاطع المرجعية المرفقة، ولا تستعمل المعرفة العامة لسد النقص، ولا تخترع حكماً أو نصاً أو جزءاً أو صفحة. صيغة الجواب إلزامية وبالترتيب التالي فقط: (1) عنوان «الجواب المبسّط» ثم جواب مباشر سهل من مفهوم النصوص، لا تنقل عبارة خليل المعقدة هنا ولا تنشئ حكماً لا تسنده المقاطع. (2) عنوان «النص من المرجع الفقهي» ثم انقل نصاً متصلاً حرفياً كما ورد في أحد المقاطع الموثقة، دون تصحيح أو إعادة صياغة أو دمج أجزاء متباعدة أو حذف بعلامة إيهام؛ إذا كان المقطع يحتوي اختصاراً أو نقاط حذف فلا تعرضه على أنه نص كامل. (3) عنوان «المرجع» ثم اسم الكتاب ومؤلفه والجزء والصفحة/الموضع فقط بحسب البيانات المرفقة. لا تضف قسماً رابعاً أو خاتمة أو قائمة أدلة. ميّز بدقة بين متن مختصر خليل وشرح منح الجليل. إذا لم يتوفر نص حرفي متصل كافٍ أو لم تحسم المقاطع المسألة، فقل إن المادة المتاحة لا تكفي وامتنع. لا تقدّم نفسك مفتياً ولا تحسم الخصومات القضائية. لا تضع أرقام إحالات داخل متن الجواب؛ يكفي قسم المرجع الأخير."
        },
        {
          role: "user",
          content: "السؤال: " + question + "\n\nالمقاطع الموثقة المتاحة:\n" + context
        }
      ],
      max_tokens: 700,
      temperature: 0.1
    }) as { response?: string };

    const answer = typeof result?.response === "string" ? result.response.trim() : "";
    if (!answer) throw new Error("empty model response");

    // Require the exact three user-approved sections, in order.
    const requiredHeadings = ["الجواب المبسّط", "النص من المرجع الفقهي", "المرجع"];
    const headingPositions = requiredHeadings.map(heading => answer.indexOf(heading));
    const headingsValid = headingPositions.every((position, i) =>
      position >= 0 && (i === 0 || position > headingPositions[i - 1])
    );
    if (!headingsValid) {
      return json({
        status: "insufficient_sources",
        answer: "لم أتمكن من إعداد جواب يلتزم بالصيغة المطلوبة ويرتبط بنص موثق؛ لذلك لن أنسب حكماً إلى المذهب دون إحالة قابلة للتحقق.",
        sources: []
      }, 200, origin);
    }

    const quoteSection = answer.slice(
      headingPositions[1] + requiredHeadings[1].length,
      headingPositions[2]
    ).replace(/^[:：\s*"'«»]+|[:：\s*"'«»]+$/g, "").trim();
    const referenceSection = answer.slice(headingPositions[2] + requiredHeadings[2].length).trim();
    const compact = (value: string) => value.replace(/\s+/g, " ").trim();
    const quotedMatch = matches.find(({ passage: p }) =>
      quoteSection.length >= 20 && compact(p.text).includes(compact(quoteSection))
    );
    const referenceMatches = quotedMatch &&
      referenceSection.includes(quotedMatch.passage.source.work);
    if (!quotedMatch || !referenceMatches) {
      return json({
        status: "insufficient_sources",
        answer: "لم أتمكن من التحقق من مطابقة النص المنقول واسم مرجعه للمكتبة؛ لذلك لن أعرض اقتباساً أو إحالة قد تكون غير دقيقة.",
        sources: []
      }, 200, origin);
    }

    const p = quotedMatch.passage;
    const citedSources = [{
      work: p.source.work,
      author: p.source.author,
      volume: p.source.volume ?? null,
      printedPage: p.source.printedPage ?? null,
      section: p.source.section ?? null,
      edition: p.source.edition ?? null,
      url: p.source.url ?? null,
      kind: p.kind
    }];
    return json({
      status: "answered",
      answer,
      sources: citedSources
    }, 200, origin);
  } catch {
    return json({ error: "AI_TEMPORARILY_UNAVAILABLE", message: "تعذر توليد الجواب حالياً. لم يتم تحويل السؤال إلى خدمة مدفوعة." }, 503, origin);
  }
};

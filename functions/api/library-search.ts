import { arabicSearchTokens, normalizeArabic, retrieveArabicPassages } from "./arabic-search";

interface SearchPassage {
  id: string;
  text: string;
  searchTokens?: string[];
  kind: "matn" | "commentary";
  reviewStatus: "pending";
  scholarlyReviewStatus: "pending";
  source: {
    work: string;
    author: string;
    volume?: number;
    digitalLocator?: string | null;
    edition?: string;
    section?: string | null;
  };
}
interface SearchIndex {
  status: "search-only";
  reviewStatus: "pending";
  scholarlyReviewStatus: "pending";
  counts: { khalil: number; minah: number; total: number };
  passages: SearchPassage[];
}
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ALLOWED_ORIGINS?: string;
  ASK_RATE_LIMIT?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}
interface Context { request: Request; env: Env }

let cachedIndex: Promise<SearchIndex | null> | null = null;

function isOutsideFiqhScope(question: string): boolean {
  const q = normalizeArabic(question);
  return [
    /(?:عقيده|عقائد|توحيد|اسماء الله|صفات الله|ايمان بالله|القضاء والقدر)/,
    /(?:تفسير|فسر|معني الايه|اسباب النزول|علوم القران|تجويد)/,
    /(?:علم|صحه|صحيح|ضعيف|تخريج|شرح|متن|سند|رواه|نص) (?:ال)?حديث|حديث (?:نبوي|صحيح|ضعيف|شريف)|رواه البخاري|رواه مسلم/,
    /(?:حنفي|حنفية|شافعي|شافعية|حنبلي|حنبلية|ظاهري|ظاهرية|المذاهب الاربعه|الفقه المقارن)/
  ].some(pattern => pattern.test(q));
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
    headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
    headers.set("access-control-allow-headers", "Content-Type");
  }
  return new Response(JSON.stringify(data), { status, headers });
}
function allowedOrigin(request: Request, env: Env) {
  const origin = request.headers.get("Origin");
  if (!origin) return new URL(request.url).origin;
  const own = new URL(request.url).origin;
  const allowed = new Set([own, ...(env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean)]);
  return allowed.has(origin) ? origin : null;
}
async function loadIndex(request: Request, env: Env): Promise<SearchIndex | null> {
  if (cachedIndex) {
    const existing = await cachedIndex;
    if (existing) return existing;
    // Do not permanently cache a transient asset-fetch failure.
    cachedIndex = null;
  }
  const pending = (async () => {
    try {
      const url = new URL("/fiqh-library/search-index.json", request.url);
      const response = await env.ASSETS.fetch(new Request(url));
      if (!response.ok) return null;
      const index = await response.json() as SearchIndex;
      if (index.status !== "search-only" || !Array.isArray(index.passages)) return null;
      return index;
    } catch { return null; }
  })();
  cachedIndex = pending;
  const result = await pending;
  if (!result && cachedIndex === pending) cachedIndex = null;
  return result;
}
async function limitRequest(request: Request, env: Env) {
  if (!env.ASK_RATE_LIMIT) return false;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const hash = Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
  const key = "ask-search:" + hash + ":" + Math.floor(Date.now() / 60000);
  const count = Number(await env.ASK_RATE_LIMIT.get(key) || "0");
  if (count >= 8) return false;
  await env.ASK_RATE_LIMIT.put(key, String(count + 1), { expirationTtl: 120 });
  return true;
}
export const onRequestOptions = ({ request, env }: Context) => {
  const origin = allowedOrigin(request, env);
  if (!origin) return new Response(null, { status: 403 });
  return new Response(null, { status: 204, headers: {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "vary": "Origin"
  }});
};
export const onRequestGet = async ({ request, env }: Context) => {
  const origin = allowedOrigin(request, env);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403, null);
  const index = await loadIndex(request, env);
  return json({
    searchAvailable: Boolean(index),
    counts: index?.counts ?? null,
    scholarlyAnsweringAvailable: false,
    message: index
      ? "البحث النصي متاح في المرجعين، لكن المقاطع لم تعتمد علمياً بعد."
      : "فهرس البحث الكامل لم يُبنَ بعد."
  }, 200, origin);
};
export const onRequestPost = async ({ request, env }: Context) => {
  const origin = allowedOrigin(request, env);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403, null);
  if (!request.headers.get("content-type")?.includes("application/json"))
    return json({ error: "JSON_REQUIRED" }, 415, origin);
  let body: { question?: unknown };
  try { body = await request.json() as { question?: unknown }; }
  catch { return json({ error: "INVALID_JSON" }, 400, origin); }
  if (typeof body.question !== "string" || !body.question.trim())
    return json({ error: "QUESTION_REQUIRED", message: "اكتب سؤالك أولاً." }, 400, origin);
  const question = body.question.trim();
  if (isOutsideFiqhScope(question)) {
    return json({
      status: "out_of_scope",
      answer: "هذه الأيقونة مخصّصة لفقه العبادات والمعاملات على المذهب المالكي، بالرجوع إلى مختصر خليل ومنح الجليل شرح مختصر خليل. لا تجيب عن العقيدة أو التفسير أو الحديث أو المذاهب الأخرى.",
      matches: [],
      scholarlyAnsweringAvailable: false
    }, 200, origin);
  }
  if (question.length > 1200)
    return json({ error: "QUESTION_TOO_LONG", message: "الحد الأقصى للسؤال 1200 حرف." }, 413, origin);
  try {
    if (!await limitRequest(request, env))
      return json({ error: "RATE_LIMITED", message: "تجاوزت عدد محاولات البحث. حاول بعد قليل." }, 429, origin);
  } catch {
    return json({ error: "RATE_LIMIT_UNAVAILABLE", message: "حماية البحث غير متاحة مؤقتاً." }, 503, origin);
  }
  const index = await loadIndex(request, env);
  if (!index)
    return json({ error: "SEARCH_INDEX_UNAVAILABLE", message: "فهرس البحث الكامل لم يُبنَ أو لم يصل إلى بيئة النشر بعد." }, 503, origin);

  // First narrow the 10k search-only corpus with a cheap normalized token scan.
  // Pending review flags are preserved throughout; the ranker is explicitly
  // invoked with includePending=true below because this endpoint is search-only.
  // The full positional/fuzzy ranker then runs only on plausible candidates,
  // avoiding quadratic typo scans across every passage on Cloudflare Workers.
  const queryForms = [...new Set(arabicSearchTokens(question).map(normalizeArabic))];
  const normalizedQuestion = normalizeArabic(question);
  const isBroadGhuslQuestion = normalizedQuestion.includes("غسل") &&
    !/(?:واجب|فرض|سنه|مندوب|موجب|كيف|متي|متى|متي|ينقض|يبطل|طريقه)/.test(normalizedQuestion);
  const shortlisted = index.passages.filter(p => {
    const corpusTokens = p.searchTokens || normalizeArabic([p.text, ...(p.topics || []), ...(p.keywords || [])].join(" ")).split(" ");
    const hasToken = (form: string) => corpusTokens.includes(form);
    if (isBroadGhuslQuestion) {
      const searchable = normalizeArabic(p.text);
      // A broad "what is ghusl?" query should retrieve the actual ghusl
      // section and its core obligations, not any long passage that happens
      // to mention ritual bathing while discussing tayammum, prayer, or
      // another chapter.
      const coreGhuslPhrases = [
        "فصل في موجبات الغسل",
        "فصل في احكام الغسل",
        "واجبات الغسل",
        "سنن الغسل",
        "مندوبات الغسل",
        "وواجبه اي الغسل",
        "يجب غسل جميع ظاهر الجسد"
      ];
      return coreGhuslPhrases.some(term => searchable.includes(normalizeArabic(term)));
    }
    // Count distinct original query words, not overlapping aliases such as "الغسل" and "غسل".
    const ignored = new Set(["ما", "ماذا", "هل", "كيف", "كيفاش", "شنوا", "شنوة", "شنو", "شنوه", "علاش", "وقتاش", "قداش", "وين", "هو", "هي", "في", "من", "عن", "على", "بعد", "نعمل"]);
    const concepts = normalizedQuestion.split(" ").filter(word => word.length > 1 && !ignored.has(word));
    // Keep the corpus scan cheap on Workers: expand only the few query
    // forms to account for common Arabic prefixes and attached pronouns.
    // This matches "وضوء" with "الوضوء" and "واجبات" with "وواجباته"
    // without running morphology over every token in the 10k-passage index.
    const expandQueryForms = (forms: string[]) => {
      const expanded = new Set(forms);
      const prefixes = ["ال", "و", "ف", "ب", "ك", "ل", "وال", "فال", "بال"];
      const suffixes = ["ه", "ها", "هم", "هن", "ك", "كم", "كن", "نا", "ي"];
      for (const form of forms) {
        for (const prefix of prefixes) expanded.add(prefix + form);
        for (const suffix of suffixes) expanded.add(form + suffix);
        for (const prefix of prefixes) {
          for (const suffix of suffixes) expanded.add(prefix + form + suffix);
        }
      }
      return [...expanded];
    };
    const matchedConcepts = concepts.filter(word => {
      const forms = expandQueryForms(arabicSearchTokens(word).map(normalizeArabic));
      return forms.some(hasToken);
    });
    const matchedCount = new Set(matchedConcepts).size;
    const singleTopicTerms = new Set([
      "غسل", "وضوء", "تيمم", "حيض", "نفاس", "صلاه", "صوم", "زكاه",
      "حج", "بيع", "قرض", "نكاح", "طلاق", "ميراث", "اجاره", "كراء"
    ]);
    const isSingleCoreTopic = concepts.length === 1 &&
      arabicSearchTokens(concepts[0]).map(normalizeArabic).some(term => singleTopicTerms.has(term));
    return isSingleCoreTopic ? matchedCount >= 1 : matchedCount >= 2;
  });
  const ranked = shortlisted;
  const rankingQuestion = isBroadGhuslQuestion ? "واجبات الغسل" : question;
  const matches = [
    ...retrieveArabicPassages(rankingQuestion, ranked.filter(p => p.source.work === "مختصر خليل"), 1, 4, true),
    ...retrieveArabicPassages(rankingQuestion, ranked.filter(p => p.source.work === "منح الجليل شرح مختصر خليل"), 1, 4, true)
  ].sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id));
  const answer = matches.length
    ? "هذه نتائج بحث نصي أولي في المرجعين. المقاطع أدناه غير مراجعة علمياً، فلا تُعامل كفتوى أو حكم معتمد. اقرأ النص في سياقه، وسنمتنع عن الجزم حتى تتم مراجعته."
    : "لم يعثر البحث النصي على مقاطع مطابقة كافية في المرجعين. هذا لا يثبت عدم وجود المسألة فيهما؛ جرّب ألفاظاً أخرى أو صياغة أقرب إلى مصطلحات الفقه.";
  return json({
    status: "search_only",
    answer,
    counts: index.counts,
    matches: matches.map(({ passage, score, matchedTerms }) => {
      let excerpt = passage.text;
      if (isBroadGhuslQuestion) {
        // Some commentary chunks begin with the end of the previous chapter
        // and only then introduce the ghusl section. Show the learner the
        // relevant section, not the unrelated preceding discussion.
        const anchors = [
          "فصل في موجبات الغسل",
          "فصل في أحكام الغسل",
          "فصل في احكام الغسل",
          "واجباته: وسننه:",
          "واجباته"
        ];
        const positions = anchors.map(anchor => excerpt.indexOf(anchor)).filter(position => position >= 0);
        if (positions.length) excerpt = excerpt.slice(Math.min(...positions)).trim();
      }
      return {
        id: passage.id,
        work: passage.source.work,
        author: passage.source.author,
        volume: passage.source.volume ?? null,
        digitalLocator: passage.source.digitalLocator ?? null,
        edition: passage.source.edition ?? null,
        kind: passage.kind,
        excerpt,
        score,
        matchedTerms,
        reviewStatus: "pending",
        scholarlyReviewStatus: "pending"
      };
    })
  }, 200, origin);
};

import { retrieveArabicPassages, type SearchablePassage } from "./arabic-search";
import { validateFiqhAnswer } from "./answer-contract";
import { DARDIR_WORK, MINAH_WORK } from "./source-priority";

interface AiBinding {
  run(model: string, input: { messages: Array<{ role: "system" | "user"; content: string }>; max_completion_tokens?: number; temperature?: number }): Promise<{ response?: string; output_text?: string; choices?: Array<{ message?: { content?: string } }> }>;
}
interface AssetBinding { fetch(request: Request): Promise<Response> }
interface RateLimitBinding {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}
interface Env {
  AI?: AiBinding;
  ASSETS?: AssetBinding;
  ASK_RATE_LIMIT?: RateLimitBinding;
  PUBLIC_ASK_ENABLED?: string;
}
interface Context {
  request: Request;
  env?: Env;
  next?: (request?: Request) => Promise<Response>;
}

type Passage = SearchablePassage & {
  kind?: string;
  searchTokens?: string[];
  source: SearchablePassage["source"] & {
    digitalLocator?: string;
    section?: string | null;
    volume?: number | null;
    edition?: string;
  };
};
type Match = { passage: Passage; score: number; matchedTerms: string[]; proximity?: number };
type QuestionTriage = { action?: "proceed" | "clarify"; question?: string };

const APPROVED_SOURCES = [DARDIR_WORK, MINAH_WORK];
const MODEL = "@cf/zai-org/glm-4.7-flash";
const MINAH_NOTICE = "لم أجد في المقاطع المتاحة من الشرح الصغير شاهداً كافياً، لذلك بحثت في منح الجليل.";
const OCR_NOTICE = "تنبيه: هذا جواب تجريبي مبني على نصوص رقمية، وبعض نص الدردير مستخرج آلياً ولم يُقابل بصرياً كله على الأصل؛ راجع موضع المرجع قبل الاعتماد العملي.";

function json(data: unknown, status = 200, origin: string | null = null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    vary: "Origin",
  });
  if (origin) {
    headers.set("access-control-allow-origin", origin);
    headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
    headers.set("access-control-allow-headers", "Content-Type");
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function originFor(request: Request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin
    ? origin || new URL(request.url).origin
    : null;
}

type IndexManifest = {
  chunksBySource?: Record<string, string[]>;
  chunks?: string[];
  counts?: { dardir: number; minah: number; total: number };
};

async function fetchStaticAsset(request: Request, env?: Env, next?: Context["next"]): Promise<Response> {
  if (env?.ASSETS) return env.ASSETS.fetch(request);
  if (next) return next(request);
  throw new Error("STATIC_ASSET_BINDING_MISSING");
}

async function loadManifest(request: Request, env?: Env, next?: Context["next"]): Promise<IndexManifest> {
  const url = new URL("/fiqh-library/search-index.json", request.url);
  const assetRequest = new Request(url, { headers: { accept: "application/json" } });
  const response = await fetchStaticAsset(assetRequest, env, next);
  if (!response.ok) throw new Error(`INDEX_MANIFEST_${response.status}`);
  const manifest = await response.json() as IndexManifest;
  if (!manifest.counts || !manifest.counts.total) throw new Error("INDEX_MANIFEST_INVALID");
  if (!manifest.chunksBySource && !Array.isArray(manifest.chunks)) throw new Error("INDEX_MANIFEST_INVALID");
  return manifest;
}

async function searchSourceMatches(
  request: Request,
  env: Env,
  manifest: IndexManifest,
  work: string,
  question: string,
  limit: number,
  next?: Context["next"]
): Promise<Match[]> {
  const filenames = manifest.chunksBySource?.[work] ||
    (Array.isArray(manifest.chunks) ? manifest.chunks : []);
  const collected: Match[] = [];
  // Read at most three source shards concurrently to keep Worker memory bounded.
  for (let index = 0; index < filenames.length; index += 3) {
    const batch = await Promise.all(filenames.slice(index, index + 3).map(async filename => {
      if (typeof filename !== "string" || !/^[a-zA-Z0-9._-]+\.json$/.test(filename)) {
        throw new Error("INDEX_CHUNK_NAME_INVALID");
      }
      const url = new URL(`/fiqh-library/${filename}`, request.url);
      const response = await fetchStaticAsset(new Request(url, { headers: { accept: "application/json" } }), env, next);
      if (!response.ok) throw new Error(`INDEX_CHUNK_${response.status}`);
      const part = await response.json() as { passages?: Passage[] };
      const passages = (Array.isArray(part.passages) ? part.passages : []).filter(p =>
        p && typeof p.text === "string" && p.text.trim() &&
        p.source && p.source.work === work &&
        APPROVED_SOURCES.includes(p.source.work) &&
        p.source.work !== "مختصر خليل"
      );
      return retrieveArabicPassages(question, passages, 2, limit, true) as Match[];
    }));
    collected.push(...batch.flat());
  }
  return collected
    .sort((a, b) => b.score - a.score || (a.proximity ?? 0) - (b.proximity ?? 0) || a.passage.id.localeCompare(b.passage.id))
    .slice(0, limit);
}

function sourceRecord(match: Match, number: number) {
  const source = match.passage.source;
  return {
    number,
    title: source.work,
    work: source.work,
    author: source.author,
    digitalLocator: source.digitalLocator || null,
    section: source.section || null,
    kind: match.passage.kind || null,
    volume: source.volume ?? null,
    edition: source.edition || null,
    score: match.score,
    snippet: match.passage.text.slice(0, 360),
    passageId: match.passage.id,
  };
}

function modelText(result: Awaited<ReturnType<AiBinding["run"]>>): string {
  return (
    typeof result?.response === "string" ? result.response :
    typeof result?.output_text === "string" ? result.output_text :
    typeof result?.choices?.[0]?.message?.content === "string" ? result.choices[0].message.content :
    ""
  ).trim();
}

async function findNeededClarification(ai: AiBinding, question: string): Promise<QuestionTriage | null> {
  try {
    const result = await ai.run(MODEL, {
      messages: [
        {
          role: "system",
          content: [
            "مهمتك الوحيدة هي فحص اكتمال وصف السائل لمسألة فقهية مالكية قبل البحث في المراجع.",
            "لا تجب عن الحكم ولا تذكر حكماً فقهياً ولا تستعمل معرفة فقهية لإصدار فتوى.",
            "اسأل سؤالاً واحداً فقط إذا كانت هناك معلومة واقعية ناقصة ويؤدي اختلاف جوابها إلى اختلاف الحكم أو شروطه.",
            "لا تسأل عن تفاصيل لا تؤثر في الحكم، ولا تطلب إعادة صياغة السؤال إذا كان مفهوماً.",
            "إذا كان السؤال كافياً للبحث، أخرج action=proceed.",
            "أخرج كائن JSON فقط: action إما proceed أو clarify، وعند clarify أضف question كسؤال واحد.",
            "اجعل سؤال الاستيضاح قصيراً ومباشراً بلغة السائل."
          ].join("\n")
        },
        { role: "user", content: `وصف المسألة وتفاصيلها التي ذكرها السائل:\n${question}` }
      ],
      max_completion_tokens: 140,
      temperature: 0,
    });
    const raw = modelText(result).replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const parsed = JSON.parse(raw) as QuestionTriage;
    if (parsed.action === "clarify" && typeof parsed.question === "string") {
      const prompt = parsed.question.trim();
      if (prompt.length >= 8 && prompt.length <= 220) return { action: "clarify", question: prompt };
    }
    if (parsed.action === "proceed") return { action: "proceed" };
    return null;
  } catch {
    // Fail closed: without a valid triage result, do not proceed to a ruling.
    return null;
  }
}

function systemPrompt() {
  return [
    "أنت مساعد بحث فقهي مالكي يعمل داخل مكتبة مغلقة.",
    "مصادرك الوحيدة هي الشواهد المرفقة من الشرح الصغير للدردير على أقرب المسالك ومنح الجليل لعليش.",
    "لا تستخدم أي معرفة خارج الشواهد، ولا تستدعِ مختصر خليل مستقلاً، ولا حاشية الصاوي، ولا أي مصدر ثالث.",
    "أجب بلغة السائل: عربية سهلة أو تونسية مفهومة. ابدأ بالحكم فقط إذا كان الشاهد يثبته بوضوح.",
    "لا تخلط بين نص الشارح وبين نقل يحكيه. لا تستنتج شرطاً أو استثناءً غير موجود في الشواهد.",
    "إذا لم تكف الشواهد لإثبات الحكم أو كانت ملتبسة، قل صراحة إن النصوص المسترجعة لا تكفي ولا تخمّن.",
    "لا تذكر صفحة أو جزءاً من عندك؛ ستضاف بيانات المواضع آلياً بعد جوابك.",
    "اكتب فقرة موجزة مترابطة، ولا تنسخ الشاهد حرفياً."
  ].join("\n");
}

export const onRequestOptions = ({ request }: Context) => {
  const origin = originFor(request);
  if (!origin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      vary: "Origin",
    },
  });
};

export const onRequestGet = async ({ request, env, next }: Context) => {
  const origin = originFor(request);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!env?.AI || (!env?.ASSETS && !next) || !env?.ASK_RATE_LIMIT || env.PUBLIC_ASK_ENABLED !== "true") {
    return json({
      searchAvailable: false,
      searchMode: "internal-maliki-library",
      answerEngineAvailable: false,
      approvedSources: APPROVED_SOURCES,
      message: "لم تُربط بعد مكتبة البحث ومحرك الإجابة في بيئة التشغيل.",
    }, 503, origin);
  }
  try {
    const manifest = await loadManifest(request, env, next);
    if (!manifest.chunksBySource?.[DARDIR_WORK]?.length || !manifest.chunksBySource?.[MINAH_WORK]?.length) {
      throw new Error("SOURCE_INDEX_MISSING");
    }
    const counts = manifest.counts;
    return json({
      searchAvailable: true,
      searchMode: "internal-maliki-library",
      answerEngineAvailable: true,
      approvedSources: APPROVED_SOURCES,
      counts,
      message: "مكتبة المرجعين متاحة للبحث.",
    }, 200, origin);
  } catch {
    return json({
      searchAvailable: false,
      searchMode: "internal-maliki-library",
      answerEngineAvailable: false,
      approvedSources: APPROVED_SOURCES,
      message: "تعذر تحميل فهرس المرجعين. لا تصدر الخدمة أحكاماً دون الفهرس.",
    }, 503, origin);
  }
};

export const onRequestPost = async ({ request, env, next }: Context) => {
  const origin = originFor(request);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ error: "JSON_REQUIRED" }, 415, origin);
  }

  let body: { question?: unknown; clarifications?: unknown };
  try {
    body = await request.json() as { question?: unknown; clarifications?: unknown };
  } catch {
    return json({ error: "INVALID_JSON" }, 400, origin);
  }
  if (typeof body.question !== "string" || !body.question.trim() || body.question.length > 1200) {
    return json({ error: "QUESTION_REQUIRED", message: "اكتب سؤالك أولاً." }, 400, origin);
  }
  const clarifications = Array.isArray(body.clarifications)
    ? body.clarifications.filter((item): item is string => typeof item === "string" && item.trim().length > 0 && item.length <= 500).slice(0, 2)
    : [];
  const completeQuestion = [body.question.trim(), ...clarifications].join("\nتفصيل إضافي من السائل: ");
  if (!env?.AI || (!env?.ASSETS && !next) || !env?.ASK_RATE_LIMIT || env.PUBLIC_ASK_ENABLED !== "true") {
    return json({
      status: "search_unavailable",
      answer: "محرك البحث أو مكتبة المرجعين غير متاحين في بيئة التشغيل حالياً.",
      sources: [],
      searchMode: "internal-maliki-library",
    }, 503, origin);
  }

  try {
    const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(clientIp));
    const fingerprint = Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
    const rateKey = `ask:v1:${fingerprint}`;
    const currentWindow = Math.floor(Date.now() / 3_600_000);
    const stored = await env.ASK_RATE_LIMIT!.get(rateKey);
    const parsed = stored ? JSON.parse(stored) as { window?: number; count?: number } : null;
    const count = parsed?.window === currentWindow && Number.isFinite(parsed.count) ? Number(parsed?.count) : 0;
    if (count >= 12) {
      return json({ status: "rate_limited", answer: "وصلت إلى الحد المؤقت للأسئلة. حاول بعد مرور ساعة.", sources: [], searchMode: "internal-maliki-library" }, 429, origin);
    }
    await env.ASK_RATE_LIMIT!.put(rateKey, JSON.stringify({ window: currentWindow, count: count + 1 }), { expirationTtl: 7200 });

    if (clarifications.length < 2) {
      const triage = await findNeededClarification(env.AI!, completeQuestion);
      if (!triage) {
        return json({
          status: "answer_failed",
          answer: "تعذر التحقق من اكتمال وصف المسألة قبل البحث؛ لذلك أوقفنا إصدار الحكم احتياطاً. أعد المحاولة بعد قليل.",
          sources: [],
          searchMode: "internal-maliki-library",
        }, 200, origin);
      }
      if (triage.action === "clarify" && triage.question) {
        return json({
          status: "clarification_needed",
          answer: "أحتاج إلى توضيح صغير حتى لا أعطيك حكماً على حالة غير حالتك.",
          clarificationQuestion: triage.question,
          sources: [],
          searchMode: "internal-maliki-library",
        }, 200, origin);
      }
    }

    const manifest = await loadManifest(request, env, next);
    const counts = manifest.counts;
    const dardir = await searchSourceMatches(request, env, manifest, DARDIR_WORK, completeQuestion, 5, next);
    const minah = await searchSourceMatches(request, env, manifest, MINAH_WORK, completeQuestion, 3, next);
    const selected = [...dardir, ...minah];
    if (!selected.length) {
      return json({
        status: "insufficient_sources",
        answer: "لم أعثر في المقاطع المفهرسة من المرجعين على شواهد قريبة تكفي للإجابة عن هذا السؤال؛ لذلك لن أعطيك حكماً بالتخمين.",
        sources: [],
        counts,
        searchMode: "internal-maliki-library",
      }, 200, origin);
    }

    const evidence = selected.map((match, index) => ({
      id: match.passage.id,
      source: match.passage.source.work,
      author: match.passage.source.author,
      locator: match.passage.source.digitalLocator || "موضع رقمي غير محدد",
      section: match.passage.source.section || null,
      text: match.passage.text,
      relevance: match.score,
      matchedTerms: match.matchedTerms,
    }));
    const result = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: systemPrompt() },
        { role: "user", content: `سؤال المتعلم وتفاصيله: ${completeQuestion}\n\nالشواهد المسترجعة حصراً:\n${JSON.stringify(evidence)}\n\nأجب من الشواهد فقط. إذا لم تثبت الجواب فامتنع.` },
      ],
      max_completion_tokens: 700,
      temperature: 0.1,
    });
    const answer = (
      typeof result?.response === "string" ? result.response :
      typeof result?.output_text === "string" ? result.output_text :
      typeof result?.choices?.[0]?.message?.content === "string" ? result.choices[0].message.content :
      ""
    ).trim();
    if (!validateFiqhAnswer(answer, selected)) {
      return json({
        status: "answer_failed",
        answer: "لم يتمكن محرك الإجابة من صياغة جواب يمكن ربطه بأمان بالشواهد المسترجعة. أعد صياغة السؤال أو راجع المرجع.",
        sources: selected.map(sourceRecord),
        counts,
        searchMode: "internal-maliki-library",
      }, 200, origin);
    }
    return json({
      status: "answered",
      answer,
      sources: selected.map(sourceRecord),
      counts,
      note: dardir.length ? OCR_NOTICE : `${MINAH_NOTICE} ${OCR_NOTICE}`,
      searchMode: "internal-maliki-library",
    }, 200, origin);
  } catch {
    return json({
      status: "technical_failure",
      answer: "حدث خلل أثناء تحميل المرجعين أو البحث فيهما. لم يصدر النظام حكماً فقهياً.",
      sources: [],
      searchMode: "internal-maliki-library",
    }, 503, origin);
  }
};

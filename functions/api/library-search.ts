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
  chunks: string[];
}
interface Env {
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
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

function hasSevereRepetition(value: string): boolean {
  const normalized = normalizeArabic(value);
  const words = normalized.split(" ").filter(Boolean);
  if (words.length < 12) return false;

  // Reject a generated answer that repeats the same full sentence.
  const sentences = value
    .split(/[.!؟؛\n]+/)
    .map(sentence => normalizeArabic(sentence).trim())
    .filter(sentence => sentence.split(" ").length >= 5);
  const sentenceCounts = new Map<string, number>();
  for (const sentence of sentences) {
    const count = (sentenceCounts.get(sentence) || 0) + 1;
    if (count >= 2) return true;
    sentenceCounts.set(sentence, count);
  }

  // Also catch repeated clauses when the model changes punctuation or spacing.
  const phraseCounts = new Map<string, number>();
  for (let i = 0; i <= words.length - 7; i += 1) {
    const phrase = words.slice(i, i + 7).join(" ");
    const count = (phraseCounts.get(phrase) || 0) + 1;
    if (count >= 3) return true;
    phraseCounts.set(phrase, count);
  }
  return false;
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
      const manifestUrl = new URL("/fiqh-library/search-index.json", request.url);
      const manifestResponse = await env.ASSETS.fetch(new Request(manifestUrl));
      if (!manifestResponse.ok) return null;
      const manifest = await manifestResponse.json() as SearchIndex;
      if (manifest.status !== "search-only" || !Array.isArray(manifest.chunks) || !manifest.chunks.length) return null;
      const chunkResponses = await Promise.all(manifest.chunks.map(filename =>
        env.ASSETS.fetch(new Request(new URL("/fiqh-library/" + filename, request.url)))
      ));
      if (chunkResponses.some(response => !response.ok)) return null;
      const chunkPayloads = await Promise.all(chunkResponses.map(response => response.json() as Promise<{ passages?: SearchPassage[] }>));
      const passages = chunkPayloads.flatMap(chunk => Array.isArray(chunk.passages) ? chunk.passages : []);
      if (passages.length !== manifest.counts.total) return null;
      return { ...manifest, passages } as SearchIndex;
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
      answer: "هذه الأيقونة مخصّصة لفقه المذهب المالكي في العبادات والمعاملات والأسرة وسائر أبواب الفقه. المصادر المفهرسة حالياً محدودة، ويجري العمل على توسيعها. لا تجيب عن العقيدة أو التفسير أو الأسئلة المستقلة في تصحيح الحديث أو المذاهب الأخرى.",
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

  // Narrow the 10k corpus in one linear pass. Query morphology is expanded
  // once, not once per passage; each corpus token is checked against a small
  // query lookup map. This avoids repeated array scans and allocations on Workers.
  const normalizedQuestion = normalizeArabic(question);
  const isBroadGhuslQuestion = normalizedQuestion.includes("غسل") &&
    !/(?:واجب|فرض|سنه|مندوب|موجب|كيف|متي|متى|ينقض|يبطل|طريقه)/.test(normalizedQuestion);

  // First AI pass: turn the learner's wording into focused search formulations.
  // It may guide retrieval only; it cannot supply rulings or evidence.
  const searchQueries = [question];
  try {
    const plan = await env.AI?.run("@cf/zai-org/glm-4.7-flash", {
      messages: [
        { role: "system", content: "أنت مخطط بحث داخل فهرس فقهي مالكي مغلق. لا تجب عن السؤال ولا تستنتج حكماً ولا تخترع مصادر. أعد JSON فقط بالشكل {\"queries\":[\"...\",\"...\"]}. اقترح صياغتين عربيتين قصيرتين كحد أقصى للبحث عن نفس المسألة، باستعمال ألفاظ فقهية مالكية محتملة وألفاظ مرادفة لما قاله السائل. لا توسع الموضوع إلى مسائل مجاورة." },
        { role: "user", content: "حوّل هذا السؤال إلى عبارتي بحث فقط: " + question }
      ],
      max_completion_tokens: 180,
      temperature: 0,
      chat_template_kwargs: { enable_thinking: false },
      store: false
    }) as { response?: string; choices?: Array<{ message?: { content?: string | null } }> };
    const rawPlan = typeof plan?.choices?.[0]?.message?.content === "string" ? plan.choices[0].message.content : plan?.response;
    if (typeof rawPlan === "string") {
      const jsonText = rawPlan.replace(/^`{3}(?:json)?/i, "").replace(/`{3}$/i, "").trim();
      const parsed = JSON.parse(jsonText) as { queries?: unknown };
      if (Array.isArray(parsed.queries)) {
        for (const candidate of parsed.queries.slice(0, 2)) {
          if (typeof candidate === "string" && candidate.trim().length >= 4 && candidate.length <= 100 &&
              !searchQueries.includes(candidate.trim())) searchQueries.push(candidate.trim());
        }
      }
    }
  } catch {
    // Deterministic search remains available if query planning is unavailable.
  }
  const ignored = new Set(["ما", "ماذا", "هل", "كيف", "كيفاش", "شنوا", "شنوة", "شنو", "شنوه", "علاش", "وقتاش", "قداش", "وين", "هو", "هي", "في", "من", "عن", "على", "بعد", "نعمل"]);
  const concepts = [...new Set(searchQueries.flatMap(query =>
    normalizeArabic(query).split(" ").filter(word => word.length > 1 && !ignored.has(word))
  ))];
  const expandQueryForms = (forms: string[]) => {
    const expanded = new Set<string>();
    const prefixes = ["ال", "و", "ف", "ب", "ك", "ل", "وال", "فال", "بال"];
    const suffixes = ["ه", "ها", "هم", "هن", "ك", "كم", "كن", "نا", "ي"];
    for (const form of forms) {
      expanded.add(form);
      for (const prefix of prefixes) expanded.add(normalizeArabic(prefix + form));
      for (const suffix of suffixes) expanded.add(normalizeArabic(form + suffix));
      for (const prefix of prefixes) {
        for (const suffix of suffixes) expanded.add(normalizeArabic(prefix + form + suffix));
      }
    }
    return [...expanded];
  };
  const formToConcepts = new Map<string, number[]>();
  concepts.forEach((word, index) => {
    const forms = expandQueryForms(arabicSearchTokens(word).map(normalizeArabic));
    for (const form of forms) {
      const owners = formToConcepts.get(form) || [];
      owners.push(index);
      formToConcepts.set(form, owners);
    }
  });
  const singleTopicTerms = new Set([
    "غسل", "وضوء", "تيمم", "حيض", "نفاس", "صلاه", "صوم", "زكاه",
    "حج", "بيع", "قرض", "نكاح", "طلاق", "ميراث", "اجاره", "كراء"
  ]);
  const isSingleCoreTopic = concepts.length === 1 &&
    arabicSearchTokens(concepts[0]).map(normalizeArabic).some(term => singleTopicTerms.has(term));
  const ghuslAnchors = [
    ["فصل", "موجبات", "الغسل"],
    ["فصل", "احكام", "الغسل"],
    ["واجبات", "الغسل"],
    ["سنن", "الغسل"],
    ["مندوبات", "الغسل"],
    ["وواجبه", "الغسل"],
    ["يجب", "غسل", "جميع", "ظاهر", "الجسد"]
  ];
  const shortlisted = index.passages.filter(p => {
    const corpusTokens = p.searchTokens || normalizeArabic([p.text, ...(p.topics || []), ...(p.keywords || [])].join(" ")).split(" ");
    if (isBroadGhuslQuestion) {
      return ghuslAnchors.some(anchor => anchor.every(token => corpusTokens.includes(normalizeArabic(token))));
    }
    if (formToConcepts.size === 0) return false;
    const matched = new Set<number>();
    for (const token of corpusTokens) {
      const owners = formToConcepts.get(token);
      if (owners) {
        for (const owner of owners) matched.add(owner);
        if (matched.size === concepts.length) break;
      }
    }
    return isSingleCoreTopic ? matched.size >= 1 : matched.size >= 2;
  });
  const ranked = shortlisted;
  const rankingQuestion = isBroadGhuslQuestion ? "واجبات الغسل" : question;
  const matches = [...new Map(searchQueries.flatMap(query => [
    ...retrieveArabicPassages(query, ranked.filter(p => p.source.work === "مختصر خليل"), 1, 4, true),
    ...retrieveArabicPassages(query, ranked.filter(p => p.source.work === "منح الجليل شرح مختصر خليل"), 1, 4, true)
  ]).map(match => [match.passage.id, match])).values()]
    .sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id))
    .slice(0, 8);
  if (!matches.length) {
    return json({
      status: "insufficient_sources",
      answer: "لم أعثر على مقاطع كافية تتناول السؤال مباشرة في المرجعين. جرّب صياغة أخرى، ولن أخمّن حكماً.",
      counts: index.counts,
      sources: []
    }, 200, origin);
  }

  // The model researches only within retrieved passages from the two local books.
  // These passages are not scholarly-approved, so the result is explicitly provisional.
  if (!env.AI) {
    return json({
      status: "insufficient_sources",
      answer: "خدمة صياغة الشرح غير متاحة حالياً؛ لم أعرض نصوصاً خاماً بديلاً عن الجواب.",
      counts: index.counts,
      sources: []
    }, 200, origin);
  }

  const context = matches.map(({ passage: p }, i) =>
    "[" + (i + 1) + "] " + p.source.work + " — " + p.source.author +
    (p.source.volume ? "، جـ " + p.source.volume : "") +
    (p.source.digitalLocator ? "، الموضع الرقمي: " + p.source.digitalLocator : "") +
    (p.source.section ? "، " + p.source.section : "") +
    "\nنوع النص: " + p.kind + "\nالنص الأصلي: " + p.text
  ).join("\n\n");

  try {
    const result = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [
        {
          role: "system",
          content: "أنت معلّم يشرح الفقه المالكي لشخص عادي مستواه متوسط. اعتمد حصراً على الشواهد والمراجع المالكية الموثوقة التي زُوّدت بها في سياق السؤال، ولا تستخدم معلوماتك العامة لإضافة حكم غير مسند. ابدأ كل إجابة بتعريف واضح ومبسط للشيء الذي سأل عنه المتعلم: ما هو؟ وما المقصود به؟ إذا كان السؤال عن حكم فعل أو واقعة، فعرّف الفعل أو المفهوم أولاً بما تسمح به المصادر، ثم انتقل إلى حكمه. لا تخترع تعريفاً اصطلاحياً إذا لم تقدمه المصادر؛ اشرح المعنى الذي يظهر من سياقها، وإذا لم يكف السياق فصرّح بذلك. بعد التعريف، اشرح ما يحتاجه السؤال بحسب طبيعته: الحكم، والسبب، والشروط، وما يجب فعله، والكيفية العملية في العبادات، والآثار والاستثناءات والحالات المختلفة، والخلاف المؤثر إن وجد. لا تسرد أركاناً أو واجبات أو سنناً لا تتصل بالسؤال. اشرح كأنك تجلس أمام المتعلم وتريد أن يفهمك من أول مرة. استعمل كلمات يومية واضحة وجملاً قصيرة وسهلة، ولا تستعمل أسلوب الكتب أو العبارات الفقهية الثقيلة. إذا اضطررت إلى كلمة فقهية، فاشرح معناها فوراً بكلمات بسيطة. لا تفترض أن القارئ يعرف المصطلحات، ولا تتكلم معه كأنه طالب متخصص. اكتب فقرة واحدة متصلة، مفصلة بالقدر الذي يوضح المسألة من غير حشو أو تكرار. اجعل كل جملة تشرح فكرة واضحة، واربط الأفكار بسلاسة. لا تضع عنواناً أو نقاطاً أو تعداداً أو فقرات متعددة، ولا تبدأ باقتباس، ولا تنقل كلام المصدر حرفياً، ولا تعرض نصوصه الخام. لا تضف أي حكم أو شرط أو استثناء غير موجود في الشواهد. إذا لم تكف الشواهد، قل ببساطة إن المصادر المتاحة لا تكفي للإجابة، ولا تخمّن. لا تذكر أسماء الكتب أو أرقام الصفحات داخل الفقرة؛ ستظهر المراجع بعد الجواب وحدها. لا تدّع أن الجواب فتوى شخصية أو مراجعة بشرية معتمدة."
        },
        {
          role: "user",
          content: "سؤال المتعلم: " + question + "\n\nالشواهد المستخرجة من المرجعين:\n" + context
        }
      ],
      max_completion_tokens: 850,
      temperature: 0.1,
      reasoning_effort: null,
      chat_template_kwargs: { enable_thinking: false },
      store: false
    }) as { response?: string; choices?: Array<{ message?: { content?: string | null } }> };
    const raw = typeof result?.choices?.[0]?.message?.content === "string"
      ? result.choices[0].message.content : result?.response;
    const answer = typeof raw === "string" ? raw.trim() : "";
    if (!answer || answer.length > 2400 || hasSevereRepetition(answer) || matches.some(({ passage }) => passage.text.length >= 100 && answer.includes(passage.text))) {
      return json({
        status: "insufficient_sources",
        answer: "لم أتمكن من صياغة شرح واضح ومقيد بالشواهد المستخرجة؛ لذلك لم أعرض نصوصاً خاماً أو حكماً غير متحقق.",
        counts: index.counts,
        sources: []
      }, 200, origin);
    }
    const sources = [...new Map(matches.map(({ passage }) => {
      const source = passage.source;
      const citationKey = [source.work, source.volume ?? "", source.digitalLocator ?? "", source.section ?? ""].join("|");
      return [citationKey, {
        work: source.work,
        author: source.author,
        volume: source.volume ?? null,
        digitalLocator: source.digitalLocator ?? null,
        section: source.section ?? null,
        edition: source.edition ?? null,
        reviewStatus: "pending",
        scholarlyReviewStatus: "pending"
      }];
    })).values()];
    return json({
      status: "answered_unreviewed",
      answer,
      counts: index.counts,
      sources,
      reviewStatus: "pending",
      scholarlyReviewStatus: "pending"
    }, 200, origin);
  } catch {
    return json({
      status: "insufficient_sources",
      answer: "تعذرت صياغة الشرح حالياً؛ لم أعرض مقتطفات المرجعين على أنها جواب.",
      counts: index.counts,
      sources: []
    }, 200, origin);
  }
};

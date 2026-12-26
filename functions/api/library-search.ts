interface Env {
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
  ASK_RATE_LIMIT?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}
interface Context { request: Request; env: Env }
type WebHit = { title: string; url: string; snippet: string; pageText?: string };
function json(data: unknown, status = 200, origin: string | null = null) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "vary": "Origin"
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
  return !origin || origin === new URL(request.url).origin ? (origin || new URL(request.url).origin) : null;
}
function decodeHtml(value: string) {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function stripHtml(value: string) {
  return decodeHtml(value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();
}
function extractSearchResults(html: string): WebHit[] {
  const results: WebHit[] = [];
  // DuckDuckGo HTML and Lite pages use different markup and may reorder attributes.
  const anchorPattern = /<a\b([^>]*class\s*=\s*["'][^"']*(?:result__a|result-link)[^"']*["'][^>]*)>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorPattern.exec(html)) && results.length < 8) {
    const attrs = match[1];
    const href = attrs.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    let url = decodeHtml(href);
    try {
      const parsed = new URL(url, "https://lite.duckduckgo.com");
      const redirect = parsed.searchParams.get("uddg");
      url = redirect ? decodeURIComponent(redirect) : parsed.href;
      const safe = new URL(url);
      if ((safe.protocol !== "https:" && safe.protocol !== "http:") || /(^|\.)duckduckgo\.com$/i.test(safe.hostname)) continue;
    } catch { continue; }
    const window = html.slice(Math.max(0, match.index - 500), Math.min(html.length, anchorPattern.lastIndex + 1800));
    const snippetMatch = window.match(/class\s*=\s*["'][^"']*(?:result__snippet|result-snippet)[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i);
    const title = stripHtml(match[2]);
    if (!title) continue;
    results.push({ title: title.slice(0, 240), url, snippet: snippetMatch ? stripHtml(snippetMatch[1]).slice(0, 700) : "" });
  }
  return results;
}
// لا يكفي مجرد ذكر اسم مختصر خليل؛ يجب أن تحتوي الصفحة نفسها على إحالة
// إلى المختصر مع نقل نصّي ظاهر يمكن فحصه، وإلا فلا تُعامل كمصدر مثبت.
const KHALIL_MARKERS = ["مختصر خليل", "قال خليل", "قول خليل", "لفظ خليل", "نص خليل"];
function hasMukhtasarKhalilText(hit: WebHit): boolean {
  const page = (hit.pageText || "").trim();
  if (!page) return false;
  const lower = page.toLowerCase();
  const mentionsKhalil = KHALIL_MARKERS.some(marker => lower.includes(marker.toLowerCase()));
  if (!mentionsKhalil) return false;
  const quotedPassages = page.match(/[«"][^»"]{35,}[»"]/g) || [];
  const explicitMatnTransfer = /(?:قال|نص|لفظ)\s+خليل[：:]?\s*[«"][^»"]{35,}[»"]/i.test(page);
  return explicitMatnTransfer || quotedPassages.some(quote => quote.length >= 45);
}
function cleanLearnerAnswer(value: string): string {
  const normalized = value.replace(/\r?\n+/g, " ").replace(/\s+/g, " ").trim();
  const sentences = normalized.split(/(?<=[.!؟؛])\s+/);
  const seen = new Set<string>();
  return sentences.filter(sentence => {
    const key = sentence.toLowerCase().replace(/[\s،؛.!؟:ـ]/g, "");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).join(" ").trim();
}
function isFiqhQuestion(_question: string): boolean {
  // هذا المسار مخصص لأيقونة الأسئلة الفقهية المالكية.
  return true;
}
function isCamelMeatEatingWuduQuestion(question: string): boolean {
  const q = question.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").toLowerCase();
  return /(?:اكل|أكل|تناول)/.test(q) &&
    /(?:لحم\s*(?:ال)?ابل|لحم\s*(?:ال)?جمل)/.test(q) &&
    /(?:وضوء|الوضوء)/.test(q);
}
function answerConfusesCamelMeatWithWaterPurity(question: string, answer: string): boolean {
  if (!isCamelMeatEatingWuduQuestion(question)) return false;
  return /(?:الماء|نجس|النجاسه|قليل|كثير|يغسل اللحم)/.test(answer);
}
function extractBingResults(html: string): WebHit[] {
  const results: WebHit[] = [];
  const blocks = html.match(/<li\b[^>]*class=["'][^"']*b_algo[^"']*["'][^>]*>[\s\S]*?<\/li>/gi) || [];
  for (const block of blocks.slice(0, 8)) {
    const anchor = block.match(/<h2[^>]*>\s*<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!anchor) continue;
    try {
      const url = new URL(decodeHtml(anchor[1]));
      if (url.protocol !== "https:" && url.protocol !== "http:") continue;
      const snippet = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "";
      results.push({ title: stripHtml(anchor[2]).slice(0, 240), url: url.href, snippet: stripHtml(snippet).slice(0, 700) });
    } catch { /* Ignore malformed result URLs. */ }
  }
  return results;
}
function extractGoogleResults(html: string): WebHit[] {
  const results: WebHit[] = [];
  const pattern = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) && results.length < 8) {
    if (!/<h3\b/i.test(match[2])) continue;
    let rawUrl = decodeHtml(match[1]);
    if (rawUrl.startsWith("/url?")) {
      try { rawUrl = new URL(rawUrl, "https://www.google.com").searchParams.get("q") || ""; } catch { continue; }
    }
    try {
      const url = new URL(rawUrl);
      if ((url.protocol !== "https:" && url.protocol !== "http:") || /(^|\.)google\.com$/i.test(url.hostname)) continue;
      const title = stripHtml(match[2]);
      if (!title) continue;
      const surrounding = html.slice(Math.max(0, match.index - 900), Math.min(html.length, pattern.lastIndex + 1400));
      const snippet = surrounding.match(/<div[^>]*>([\s\S]{0,1000}?)<\/div>/i)?.[1] || "";
      results.push({ title: title.slice(0, 240), url: url.href, snippet: stripHtml(snippet).slice(0, 700) });
    } catch { /* Ignore malformed result URLs. */ }
  }
  return results;
}
async function searchWeb(query: string): Promise<WebHit[]> {
  const headers = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122 Safari/537.36", "accept": "text/html,application/xhtml+xml" };
  const engines = [
    { name: "DuckDuckGo Lite", url: "https://lite.duckduckgo.com/lite/?kl=wt-wt&q=" + encodeURIComponent(query), parse: extractSearchResults },
    { name: "DuckDuckGo HTML", url: "https://html.duckduckgo.com/html/?kl=wt-wt&q=" + encodeURIComponent(query), parse: extractSearchResults },
    { name: "Bing", url: "https://www.bing.com/search?q=" + encodeURIComponent(query) + "&count=8", parse: extractBingResults },
    { name: "Google", url: "https://www.google.com/search?q=" + encodeURIComponent(query) + "&num=8", parse: extractGoogleResults }
  ];
  const failures: string[] = [];
  for (const engine of engines) {
    try {
      const response = await fetch(engine.url, { headers, signal: AbortSignal.timeout(9000), redirect: "follow" });
      if (!response.ok) {
        failures.push(engine.name + ": HTTP " + response.status);
        continue;
      }
      const html = (await response.text()).slice(0, 900000);
      const hits = engine.parse(html);
      if (hits.length) return hits;
      failures.push(engine.name + ": لم تُستخرج نتائج (قد تكون صفحة حظر أو تغيّر التنسيق)");
    } catch (error) {
      failures.push(engine.name + ": " + (error instanceof Error ? error.message : "فشل الاتصال"));
    }
  }
  throw new Error(failures.join("؛ ") || "تعذر الوصول إلى محركات البحث.");
}
async function readPage(hit: WebHit): Promise<WebHit> {
  try {
    const u = new URL(hit.url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return hit;
    const res = await fetch(u.href, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; DaleelAlBidaya/1.0)", "accept": "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(7000),
      redirect: "follow"
    });
    if (!res.ok) return hit;
    const type = res.headers.get("content-type") || "";
    if (!type.includes("text/html") && !type.includes("application/xhtml+xml")) return hit;
    const html = (await res.text()).slice(0, 450000);
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
    const main = html.match(/<(?:main|article)[^>]*>([\s\S]*?)<\/(?:main|article)>/i)?.[1];
    const text = stripHtml(main || html).slice(0, 5200);
    return { ...hit, title: title ? stripHtml(title).slice(0, 240) : hit.title, pageText: text };
  } catch { return hit; }
}
function modelText(value: any): string {
  if (typeof value?.choices?.[0]?.message?.content === "string") return value.choices[0].message.content;
  return typeof value?.response === "string" ? value.response : "";
}
async function rateLimit(request: Request, env: Env) {
  if (!env.ASK_RATE_LIMIT) return true;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const hash = Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
  const key = "ask-web:" + hash + ":" + Math.floor(Date.now() / 60000);
  const count = Number(await env.ASK_RATE_LIMIT.get(key) || "0");
  if (count >= 8) return false;
  await env.ASK_RATE_LIMIT.put(key, String(count + 1), { expirationTtl: 120 });
  return true;
}
export const onRequestOptions = ({ request }: Context) => {
  const origin = originFor(request);
  if (!origin) return new Response(null, { status: 403 });
  return new Response(null, { status: 204, headers: {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "vary": "Origin"
  }});
};
export const onRequestGet = ({ request }: Context) => {
  const origin = originFor(request);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  return json({
    searchAvailable: true,
    searchMode: "open-web",
    answerEngineAvailable: true,
    message: "البحث المفتوح على الويب متاح، ولا يقتصر على الكتب المفهرسة داخل التطبيق."
  }, 200, origin);
};
export const onRequestPost = async ({ request, env }: Context) => {
  const origin = originFor(request);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!request.headers.get("content-type")?.includes("application/json"))
    return json({ error: "JSON_REQUIRED" }, 415, origin);
  let body: { question?: unknown };
  try { body = await request.json() as { question?: unknown }; }
  catch { return json({ error: "INVALID_JSON" }, 400, origin); }
  if (typeof body.question !== "string" || !body.question.trim() || body.question.length > 1200)
    return json({ error: "QUESTION_REQUIRED", message: "اكتب سؤالك أولاً." }, 400, origin);
  const question = body.question.trim();
  if (!env.AI) return json({ status: "unavailable", answer: "محرك الذكاء الاصطناعي غير متاح حالياً.", sources: [] }, 503, origin);
  try {
    if (!await rateLimit(request, env))
      return json({ status: "rate_limited", answer: "تجاوزت عدد محاولات البحث مؤقتاً. حاول بعد قليل.", sources: [] }, 429, origin);
  } catch {
    return json({ status: "unavailable", answer: "تعذرت حماية خدمة البحث مؤقتاً.", sources: [] }, 503, origin);
  }

  try {
    let queries = [question];
    try {
      const plan = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
        messages: [
          { role: "system", content: "أنت مساعد بحث على الويب. حوّل سؤال المستخدم إلى عبارتي بحث فقط، بلغة عربية مناسبة لمحركات البحث، وحافظ على نفس المقصود. أعد JSON فقط بالشكل {\"queries\":[\"...\",\"...\"]}. لا تجب عن السؤال." },
          { role: "user", content: question }
        ],
        max_completion_tokens: 160, temperature: 0,
        chat_template_kwargs: { enable_thinking: false }, store: false
      });
      const raw = modelText(plan).replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.queries)) {
        queries = [...new Set([question, ...parsed.queries.filter((x: unknown) => typeof x === "string" && x.trim().length >= 3 && x.length <= 140).slice(0, 2)])];
      }
    } catch { /* Search the original wording if query reformulation fails. */ }

    const malikiQueries = isFiqhQuestion(question)
      ? [
          question + ' "مختصر خليل" نص المسألة',
          ...queries.slice(1, 3).map(query => query + ' "مختصر خليل"')
        ].slice(0, 3)
      : queries.slice(0, 3);
    const batches = await Promise.allSettled(malikiQueries.map(searchWeb));
    const found = batches.flatMap(item => item.status === "fulfilled" ? item.value : []);
    const unique = [...new Map(found.map(hit => [hit.url, hit])).values()].slice(0, 12);
    if (!unique.length) return json({
      status: "search_unavailable",
      answer: "لم أستطع الوصول إلى نتائج بحث الويب الآن. لم أجب من الذاكرة بديلاً عن البحث.",
      sources: [], searchMode: "open-web"
    }, 200, origin);

    const pages = await Promise.all(unique.map(readPage));
    const acceptedPages = isFiqhQuestion(question) ? pages.filter(hasMukhtasarKhalilText) : pages;
    if (!acceptedPages.length) return json({
      status: "insufficient_maliki_sources",
      answer: "بحثت عن نص المسألة في مختصر خليل، لكن لم أعثر في النتائج المتاحة على نصٍّ كافٍ يمكن التحقق منه. لذلك لن أستبدل به قولاً من شرح أو كتاب آخر أو مذهب آخر، ولن أستنتج الحكم دون نص المختصر.",
      sources: [], searchMode: "open-web",
      note: "لا يُقبل للاستدلال إلا نص مختصر خليل؛ وتُستخدم شروحه لفهم عبارته فقط."
    }, 200, origin);
    const pagesForAnswer = acceptedPages.slice(0, 6);
    const usable = pagesForAnswer.map((hit, i) => ({
      number: i + 1, title: hit.title, url: hit.url, snippet: hit.snippet,
      pageText: hit.pageText || "لم أتمكن من قراءة نص الصفحة مباشرة؛ المتاح مقتطف محرك البحث فقط."
    }));
    const context = usable.map(hit =>
      "[" + hit.number + "] " + hit.title + "\nالرابط: " + hit.url +
      "\nمقتطف البحث: " + hit.snippet + "\nمحتوى الصفحة المستخرج: " + hit.pageText
    ).join("\n\n");

    const generated = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [
        {
          role: "system",
          content: "أنت مساعد يجيب عن الأسئلة الفقهية على المذهب المالكي. افهم السؤال كما يكتبه صاحبه، بالفصحى أو الدارجة أو مع أخطاء إملائية، ولا تفرض عليه أسئلة أو صيغاً جاهزة. أجب عن المسألة التي سأل عنها فقط. ابدأ بالحكم مباشرة، ثم اشرح معناه بلغة عربية سهلة وبسيطة في فقرة واحدة مترابطة، على غرار: الحكم الواضح ثم أثره العملي على السائل. لا تكرر المعنى ولا تضف احتمالات أو مسائل جانبية لا يحتاج إليها السؤال، ولا تستعمل عبارات تثير الشك في حكم لم يسأل عنه القارئ. الدليل المعتمد لإثبات الحكم المالكي في هذه الأيقونة هو نص مختصر خليل وحده. يجوز الرجوع إلى شروح خليل لفهم عبارته فقط، ولا يجوز أن تنشئ الشروح حكماً غير موجود في المختصر أو أن تنسب إلى خليل كلام الشارح. لا تعتمد قول الجمهور أو كتب المذاهب الأخرى أو الفتاوى العامة لإثبات الحكم. إذا لم يظهر نص مختصر خليل المتعلق بالمسألة بوضوح، فقل باختصار إنك لم تعثر على نص كافٍ في مختصر خليل، ولا تخمّن الحكم ولا تستبدل به مرجعاً آخر. لا تخترع نصاً أو إحالة أو صفحة. اجعل الجواب فقرة واحدة بلا عناوين أو تعداد، ثم اعرض المصادر ذات الصلة بعده. لا تدّع أن الإجابة مراجعة بشرية أو فتوى معتمدة."
        },
        { role: "user", content: "سؤال المستخدم: " + question + "\n\nنتائج البحث ومحتوى الصفحات:\n" + context }
      ],
      max_completion_tokens: 1100, temperature: 0.15,
      chat_template_kwargs: { enable_thinking: false }, store: false
    });
    const answer = cleanLearnerAnswer(modelText(generated));
    // منع الخلط المعروف بين حكم أكل اللحم ومسألة الماء الذي لامسه.
    // عند ظهور هذا الخلط نمتنع عن عرض جواب مضلل بدلاً من تمريره.
    if (answerConfusesCamelMeatWithWaterPurity(question, answer)) return json({
      status: "insufficient_maliki_sources",
      answer: "لم أتمكن من التحقق من نص مختصر خليل المتعلق بسؤالك على وجه يمنع الخلط بين المسائل. لذلك لن أعرض حكماً غير موثوق.",
      sources: [], searchMode: "open-web"
    }, 200, origin);
    if (!answer || answer.length > 5000) return json({
      status: "answer_failed", answer: "عثرت على نتائج بحث، لكن تعذر توليد إجابة واضحة منها الآن.",
      sources: usable.map(({ title, url }) => ({ title, url }))
    }, 200, origin);
    return json({
      status: "answered_unreviewed", answer,
      sources: usable.map(({ number, title, url, snippet }) => ({ number, title, url, snippet })),
      searchMode: "open-web",
      note: "هذه إجابة مولدة من بحث ويب آلي؛ راجع الروابط الأصلية قبل اعتمادها."
    }, 200, origin);
  } catch (error) {
    return json({
      status: "search_unavailable",
      answer: "تعذر إكمال البحث المفتوح حالياً. حاول مرة أخرى بعد قليل.",
      sources: [],
      detail: error instanceof Error ? error.message : "UNKNOWN"
    }, 502, origin);
  }
};
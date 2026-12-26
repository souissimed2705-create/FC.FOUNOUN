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
// مصادر مالكية أصلية مشهورة؛ لا تُقبل نتائج المواقع العامة لمجرد أنها تذكر "الجمهور".
const MALIKI_REFERENCE_MARKERS = [
  "مختصر خليل", "منح الجليل", "الشرح الكبير", "حاشية الدسوقي",
  "مواهب الجليل", "التاج والإكليل", "المدونة", "النوادر والزيادات",
  "البيان والتحصيل", "الذخيرة للقرافي", "بداية المجتهد",
  "رسالة ابن أبي زيد", "الرسالة لابن أبي زيد", "كفاية الطالب الرباني",
  "الشرح الصغير", "بلغة السالك", "الفواكه الدواني", "عقد الجواهر الثمينة",
  "الجامع لمسائل المدونة", "المقدمات الممهدات"
];
function hasMalikiReference(hit: WebHit): boolean {
  const text = (hit.title + " " + hit.snippet + " " + (hit.pageText || "")).toLowerCase();
  return MALIKI_REFERENCE_MARKERS.some(marker => text.includes(marker.toLowerCase()));
}
function isFiqhQuestion(_question: string): boolean {
  // هذا المسار مخصص لأيقونة الأسئلة الفقهية المالكية.
  return true;
}
async function searchWeb(query: string): Promise<WebHit[]> {
  const headers = { "user-agent": "Mozilla/5.0 (compatible; DaleelAlBidaya/1.0)", "accept": "text/html,application/xhtml+xml" };
  const endpoints = [
    "https://lite.duckduckgo.com/lite/?kl=wt-wt&q=" + encodeURIComponent(query),
    "https://html.duckduckgo.com/html/?kl=wt-wt&q=" + encodeURIComponent(query)
  ];
  let lastError: unknown;
  for (const url of endpoints) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(10000), redirect: "follow" });
      if (!response.ok) throw new Error("محرك البحث أعاد HTTP " + response.status);
      const hits = extractSearchResults((await response.text()).slice(0, 900000));
      if (hits.length) return hits;
      lastError = new Error("وصل رد من محرك البحث لكن لم تُستخرج منه نتائج؛ قد تكون صفحة حظر أو تغيّر تنسيقها.");
    } catch (error) { lastError = error; }
  }
  throw lastError instanceof Error ? lastError : new Error("تعذر الوصول إلى محرك البحث.");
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
          question + " مختصر خليل منح الجليل",
          question + " مواهب الجليل التاج والإكليل المدونة",
          question + " الشرح الكبير الدردير حاشية الدسوقي"
        ]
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
    const acceptedPages = isFiqhQuestion(question) ? pages.filter(hasMalikiReference) : pages;
    if (!acceptedPages.length) return json({
      status: "insufficient_maliki_sources",
      answer: "بحثت في المصادر المالكية المعروفة، لكن لم أعثر في النتائج المتاحة على نصٍّ كافٍ من مرجع مالكي معروف يثبت الحكم. لذلك لن أنقل حكماً من مذهب آخر على أنه المذهب المالكي، ولن أستنتج الحكم دون مستند.",
      sources: [], searchMode: "open-web",
      note: "لم تُقبل نتائج المواقع العامة أو المذاهب الأخرى بديلاً عن المرجع المالكي."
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
          content: "أنت مساعد بحث فقهي متخصص في المذهب المالكي. المصادر المقبولة لإثبات الحكم المالكي هي النصوص المنقولة من المراجع المالكية المعروفة فقط، مثل مختصر خليل وشروحه المعتمدة (منح الجليل، الشرح الكبير للدردير، حاشية الدسوقي، الشرح الصغير، بلغة السالك)، ومواهب الجليل، والتاج والإكليل، والمدونة، والنوادر والزيادات، والبيان والتحصيل، والذخيرة للقرافي، ورسالة ابن أبي زيد وشروحها، والفواكه الدواني، وكفاية الطالب الرباني، وبداية المجتهد عند المقارنة المذهبية. لا تعتمد مواقع الفتاوى العامة أو المواقع الحنبلية أو الشافعية أو الحنفية أو الموسوعات المقارنة لإثبات الحكم المالكي، حتى لو قالت إن هذا قول الجمهور. لا تنسب قولاً للمالكية إلا إذا كان نص المرجع المالكي نفسه واضحاً في ذلك. المصادر غير المالكية لا تذكرها إلا إذا طلب المستخدم مقارنة المذاهب، وعندها افصلها صراحة عن الحكم المالكي. إذا لم تظهر نتائج من مرجع مالكي معروف أو لم يكن نصه كافياً، صرّح بعدم كفاية المصادر المالكية ولا تستعر حكماً من مذهب آخر ولا تستنتج. افهم السؤال حتى لو كان بالدارجة أو فيه أخطاء. لا تخترع مصدراً أو نسبة أو رابطاً. استشهد داخل الجواب بأرقام المصادر مثل [1] و[2]، ولا تستخدم معلومة لا تسندها النتائج. ميّز النص الأصلي للكتاب من المقال الذي ينقله. لا تدّع أن البحث مراجعة علمية بشرية أو فتوى معتمدة. اكتب الجواب في فقرة واحدة مترابطة بلغة عربية سهلة، دون عناوين أو تعداد أو نقاط أو تنسيق Markdown، وبقدر حاجة السؤال دون حشو."
        },
        { role: "user", content: "سؤال المستخدم: " + question + "\n\nنتائج البحث ومحتوى الصفحات:\n" + context }
      ],
      max_completion_tokens: 1100, temperature: 0.15,
      chat_template_kwargs: { enable_thinking: false }, store: false
    });
    const answer = modelText(generated).trim();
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
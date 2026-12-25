interface Env {
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
}
interface Context { request: Request; env: Env }
type Hit = {
  book?: string;
  author?: string;
  volume?: string | number | null;
  printedPage?: string | number | null;
  arabic?: string;
  text?: string;
  matchedIn?: string;
  sourceUrl?: string;
  edition?: string;
  publisher?: string;
};
const ENDPOINT = "https://qurangallery.com/mcp/shamela";

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
}
async function rpc(method: string, params: Record<string, unknown>, id: number, session?: string) {
  const headers = new Headers({
    "content-type": "application/json",
    "accept": "application/json, text/event-stream"
  });
  if (session) headers.set("mcp-session-id", session);
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers,
    signal: AbortSignal.timeout(14000),
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params })
  });
  if (!res.ok) throw new Error("مكتبة الشاملة الخارجية أعادت HTTP " + res.status);
  const sessionId = res.headers.get("mcp-session-id") || session;
  const raw = await res.text();
  let parsed: any;
  try { parsed = JSON.parse(raw); }
  catch {
    const dataLine = raw.split("\n").find(line => line.startsWith("data:"));
    if (!dataLine) throw new Error("استجابة مكتبة المراجع غير مفهومة.");
    parsed = JSON.parse(dataLine.slice(5).trim());
  }
  if (parsed.error) throw new Error(parsed.error.message || "تعذر تنفيذ بحث المكتبة.");
  return { result: parsed.result, session: sessionId };
}
async function shamelaSearch(query: string): Promise<Hit[]> {
  const init = await rpc("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "daleel-albidaya", version: "1.0.0" }
  }, 1);
  const headersSession = init.session;
  const called = await rpc("tools/call", {
    name: "shamela_search_library",
    arguments: { query, scope: "fiqh-maliki", limit: 8 }
  }, 2, headersSession);
  const result = called.result || {};
  const candidates: any[] = [];
  const visit = (value: any, depth = 0) => {
    if (!value || depth > 7) return;
    if (Array.isArray(value)) { for (const item of value) visit(item, depth + 1); return; }
    if (typeof value !== "object") return;
    for (const key of ["passages", "results", "matches", "hits"]) {
      if (Array.isArray(value[key])) candidates.push(...value[key]);
    }
    if (Array.isArray(value.content)) {
      for (const item of value.content) {
        if (typeof item?.text === "string") {
          try { visit(JSON.parse(item.text), depth + 1); } catch { /* non-JSON explanatory text */ }
        } else visit(item, depth + 1);
      }
    }
    if (value.structuredContent) visit(value.structuredContent, depth + 1);
    if (value.data) visit(value.data, depth + 1);
  };
  visit(result);
  const seen = new Set<string>();
  return candidates.map((item: any) => ({
    book: item.book || item.title || item.work,
    author: item.author,
    volume: item.volume ?? item.vol ?? null,
    printedPage: item.printedPage ?? item.page ?? null,
    arabic: item.arabic || item.text || item.snippet,
    matchedIn: item.matchedIn || "unknown",
    sourceUrl: item.sourceUrl || item.url,
    edition: item.edition,
    publisher: item.publisher
  })).filter((hit: Hit) => {
    if (!hit.arabic || !hit.book || !hit.author) return false;
    const key = [hit.book, hit.volume, hit.printedPage, hit.arabic.slice(0, 80)].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 12);
}
function extractText(value: any): string {
  if (typeof value?.choices?.[0]?.message?.content === "string") return value.choices[0].message.content;
  if (typeof value?.response === "string") return value.response;
  return "";
}
export const onRequestPost = async ({ request, env }: Context) => {
  let body: { question?: unknown };
  try { body = await request.json() as { question?: unknown }; } catch { return response({ message: "بيانات السؤال غير صالحة." }, 400); }
  if (typeof body.question !== "string" || !body.question.trim() || body.question.length > 1200)
    return response({ message: "اكتب سؤالاً واضحاً لا يتجاوز 1200 حرف." }, 400);
  if (!env.AI) return response({ status: "insufficient_sources", answer: "محرك صياغة الإجابة غير متاح حالياً.", sources: [] }, 503);

  try {
    const plan = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [
        { role: "system", content: "حوّل السؤال إلى 3 عبارات بحث عربية قصيرة في الفقه المالكي. أعد JSON فقط بالشكل {\"queries\":[...]}. لا تجب عن السؤال." },
        { role: "user", content: body.question.trim() }
      ],
      max_completion_tokens: 160, temperature: 0, chat_template_kwargs: { enable_thinking: false }, store: false
    });
    let queries = [body.question.trim()];
    const planText = extractText(plan);
    if (planText) {
      const clean = planText.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(clean);
      if (Array.isArray(parsed.queries)) queries = [...new Set([...queries, ...parsed.queries.filter((x: unknown) => typeof x === "string" && x.length >= 3 && x.length <= 100).slice(0, 2)])];
    }
    const results: Hit[] = [];
    for (const query of queries.slice(0, 3)) {
      try { results.push(...await shamelaSearch(query)); } catch { /* continue with the next wording */ }
      if (results.length >= 8) break;
    }
    const hits = [...new Map(results.map(hit => [[hit.book, hit.volume, hit.printedPage, hit.arabic?.slice(0, 80)].join("|"), hit])).values()].slice(0, 10);
    if (!hits.length) return response({
      status: "insufficient_sources",
      answer: "بحثت في رفّ الفقه المالكي بالمكتبة الخارجية، لكن لم تصلني مقاطع قابلة للتحقق لهذا السؤال. لم أخترع جواباً.",
      sources: [], researchSource: "Quran Gallery MCP / Maktabah al-Shamela"
    });
    const evidence = hits.map((hit, i) =>
      "[" + (i + 1) + "] الكتاب: " + hit.book + "؛ المؤلف: " + hit.author +
      "؛ الجزء: " + (hit.volume ?? "غير مذكور") + "؛ الصفحة المطبوعة: " + (hit.printedPage ?? "غير مذكورة") +
      "؛ الطبعة: " + (hit.edition || "غير مسجلة") + "؛ موضع المطابقة: " + hit.matchedIn +
      "؛ رابط المصدر: " + (hit.sourceUrl || "غير متاح") + "\nالنص: " + hit.arabic
    ).join("\n\n");
    const generated = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [
        { role: "system", content: "أنت باحث مساعد في الفقه المالكي. هذه نتائج بحث مباشرة من رف الفقه المالكي في المكتبة الشاملة عبر خدمة خارجية، وليست أحكاماً معتمدة آلياً. أجب بالعربية السهلة وبفقرة مترابطة واحدة تبدأ بتعريف المسألة، ثم وضح الحكم والشروط والتفاصيل والاستثناءات التي تسندها النصوص فقط. لا تخلط كلام المؤلف بكلام الحاشية: إذا كان matchedIn=footnote فلا تنسبه للمؤلف، ويمكنك ذكره بوصفه حاشية فقط. لا تخترع نسبة أو صفحة أو طبعة أو حكم. إذا كانت الشواهد متعارضة فاذكر الخلاف ولا تحسمه بلا مرجح. إذا لم تكف الشواهد فقل ذلك. لا تدّع أن البحث أو الإجابة مراجعة بشرية أو فتوى معتمدة. لا تعرض نصوصاً مطولة حرفياً." },
        { role: "user", content: "السؤال: " + body.question.trim() + "\n\nنتائج البحث المالكي:\n" + evidence }
      ],
      max_completion_tokens: 950, temperature: 0.1,
      chat_template_kwargs: { enable_thinking: false }, store: false
    });
    const answer = extractText(generated).trim();
    if (!answer || answer.length > 3200) return response({ status: "insufficient_sources", answer: "وصلتني نصوص من المكتبة، لكن تعذر توليد شرح منضبط منها.", sources: [] });
    const sources = hits.map(hit => ({
      work: hit.book, author: hit.author, volume: hit.volume ?? null,
      printedPage: hit.printedPage ?? null, edition: hit.edition ?? null,
      url: hit.sourceUrl ?? null, matchedIn: hit.matchedIn || "unknown",
      scholarlyReviewStatus: "unreviewed-external"
    }));
    return response({
      status: "answered_unreviewed", answer, sources,
      researchSource: "Quran Gallery MCP / Maktabah al-Shamela",
      note: "نتائج البحث من رف الفقه المالكي. دقة الطبعات والنقول تحتاج إلى مراجعة النسخة المصورة عند الاستدلال الدقيق."
    });
  } catch (error) {
    return response({
      status: "insufficient_sources",
      answer: "تعذر الاتصال بمكتبة البحث الخارجية الآن. لم أستبدل ذلك بجواب من الذاكرة.",
      sources: [], detail: error instanceof Error ? error.message : "UNKNOWN"
    }, 502);
  }
};

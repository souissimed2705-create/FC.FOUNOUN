interface Context { request: Request }

const NOT_READY =
  "مكتبة اسأل في دينك قيد التجهيز والمراجعة. المرجعان المعتمدان حصراً هما الشرح الصغير للدردير على أقرب المسالك، ومنح الجليل شرح مختصر خليل. لم تكتمل بعد مراجعة النصوص والشواهد؛ لذلك لا يصدر التطبيق أحكاماً فقهية حالياً.";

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

function allowedOrigin(request: Request) {
  const origin = request.headers.get("Origin");
  const own = new URL(request.url).origin;
  return !origin || origin === own ? (origin || own) : null;
}

export const onRequestOptions = ({ request }: Context) => {
  const origin = allowedOrigin(request);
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

export const onRequestGet = async ({ request }: Context) => {
  const origin = allowedOrigin(request);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  return json({
    ready: false,
    status: "preparing",
    verifiedPassages: 0,
    approvedSourcesCovered: 0,
    approvedSourcesRequired: 2,
    approvedSources: [
      "الشرح الصغير للدردير على أقرب المسالك",
      "منح الجليل شرح مختصر خليل",
    ],
    message: NOT_READY,
  }, 503, origin);
};

export const onRequestPost = async ({ request }: Context) => {
  const origin = allowedOrigin(request);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ error: "JSON_REQUIRED" }, 415, origin);
  }

  let body: { question?: unknown };
  try {
    body = await request.json() as { question?: unknown };
  } catch {
    return json({ error: "INVALID_JSON" }, 400, origin);
  }

  if (typeof body.question !== "string" || !body.question.trim()) {
    return json({ error: "QUESTION_REQUIRED", message: "اكتب سؤالك أولاً." }, 400, origin);
  }
  if (body.question.length > 1200) {
    return json({ error: "QUESTION_TOO_LONG", message: "الحد الأقصى للسؤال 1200 حرف." }, 413, origin);
  }

  // Deliberately fail closed. The previous answer route consumed a legacy
  // Khalil matn corpus; it must remain unusable until the two approved sources
  // have been extracted, reviewed, and explicitly enabled.
  return json({
    status: "insufficient_sources",
    answer: NOT_READY,
    sources: [],
    searchMode: "internal-maliki-library",
  }, 200, origin);
};

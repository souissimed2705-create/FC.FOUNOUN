interface Context { request: Request }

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

const NOT_READY =
  "مكتبة اسأل في دينك قيد التجهيز والمراجعة. المرجعان المعتمدان هما الشرح الصغير للدردير على أقرب المسالك ومنح الجليل شرح مختصر خليل. لم تكتمل بعد عملية استخراج النصوص وفصلها والتحقق منها وفهرستها؛ لذلك لا يصدر التطبيق أحكاماً فقهية حالياً.";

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

export const onRequestGet = async ({ request }: Context) => {
  const origin = originFor(request);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  return json({
    searchAvailable: false,
    searchMode: "internal-maliki-library",
    answerEngineAvailable: false,
    approvedSources: [
      "الشرح الصغير للدردير على أقرب المسالك",
      "منح الجليل شرح مختصر خليل",
    ],
    message: NOT_READY,
  }, 503, origin);
};

export const onRequestPost = async ({ request }: Context) => {
  const origin = originFor(request);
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

  if (typeof body.question !== "string" || !body.question.trim() || body.question.length > 1200) {
    return json({ error: "QUESTION_REQUIRED", message: "اكتب سؤالك أولاً." }, 400, origin);
  }

  return json({
    status: "insufficient_sources",
    answer: NOT_READY,
    sources: [],
    searchMode: "internal-maliki-library",
  }, 200, origin);
};

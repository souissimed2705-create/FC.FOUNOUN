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
  ALLOWED_ORIGINS?: string;\n  PUBLIC_ASK_ENABLED?: string;\n  ASK_RATE_LIMIT?: { get(key: string): Promise<string | null>; put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void> };
}
interface Context { request: Request; env: Env }
const MODEL = "@cf/zai-org/glm-4.7-flash";
const MAX_QUESTION_CHARS = 1200;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const recent = new Map<string, { start: number; count: number }>();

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
  return s.toLocaleLowerCase("ar").replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}
function tokens(s: string) { return normalize(s).split(" ").filter(x => x.length > 1); }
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
  if (!env.ASK_RATE_LIMIT) return false;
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
  } catch { return null; }
}
export const onRequestGet = async ({ request, env }: Context) => {
  const origin = allowedOrigin(request, env);
  if (!origin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403, null);
  const corpus = await loadCorpus(request, env);
  const verifiedCount = corpus?.passages?.filter(p => p.reviewStatus === "verified").length || 0;
  const ready = env.PUBLIC_ASK_ENABLED === "true" &&
    corpus?.status === "ready" && verifiedCount > 0 &&
    Boolean(env.AI) && Boolean(env.ASK_RATE_LIMIT);
  return json({
    ready,
    status: ready ? "ready" : "preparing",
    message: ready ? "الخدمة متاحة" : "يجري استكمال المكتبة العلمية والتهيئة التقنية قبل إتاحة الإجابة.",
  }, 200, origin);
};

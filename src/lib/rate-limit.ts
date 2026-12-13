// Rate limiter in-memory (cukup untuk 1 instance / dev). Di Vercel serverless gunakan Upstash Ratelimit.
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs = 60_000) {
  const now = Date.now(); const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return true; }
  h.n += 1; return h.n <= max;
}

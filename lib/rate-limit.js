import { getRedis } from "./redis.js";

const localWindows = new Map();

export async function rateLimit(key, limit = 30, windowSeconds = 60) {
  const redis = getRedis();
  if (redis) {
    const redisKey = `numberout:rate:${key}`;
    const count = await redis.eval(
      "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; return n",
      1,
      redisKey,
      windowSeconds,
    );
    if (count > limit) {
      const ttl = await redis.ttl(redisKey);
      return { allowed: false, retryAfter: Math.max(ttl, 1) };
    }
    return { allowed: true };
  }
  // Single-process development fallback. Production requires shared Redis.
  const now = Date.now();
  const entry = localWindows.get(key);
  if (!entry || now >= entry.resetAt) {
    localWindows.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true };
  }
  entry.count += 1;
  return entry.count <= limit
    ? { allowed: true }
    : { allowed: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
}

// Fixed-window per-key rate limiter using Redis INCR + EXPIRE

export async function checkRateLimit(redis, key, maxPerMinute) {
  const windowKey = `rl:${key}:${Math.floor(Date.now() / 60000)}`;
  const count = await redis.incr(windowKey);
  if (count === 1) {
    await redis.expire(windowKey, 65);
  }
  return count <= maxPerMinute;
}


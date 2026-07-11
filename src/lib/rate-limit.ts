import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Shared Redis client — reused across requests (module-level singleton)
let redis: Redis | null = null
let ratelimiter: Ratelimit | null = null

function getRedis(): Redis | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null
  }
  if (!redis) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  }
  return redis
}

/**
 * Returns a rate limiter instance using sliding window algorithm.
 * Limits: 60 requests per minute per API key.
 * Returns null if Upstash is not configured (fails open — no rate limit enforced).
 */
export function getRateLimiter(): Ratelimit | null {
  const client = getRedis()
  if (!client) return null

  if (!ratelimiter) {
    ratelimiter = new Ratelimit({
      redis: client,
      // Sliding window: 60 requests per 60 seconds per identifier
      limiter: Ratelimit.slidingWindow(60, '60 s'),
      analytics: true,
      prefix: 'aximind:rl:api',
    })
  }
  return ratelimiter
}

export interface RateLimitResult {
  allowed: boolean
  limit: number
  remaining: number
  reset: number // unix ms timestamp when the window resets
}

/**
 * Check rate limit for a given identifier (API key hash or IP).
 * Always returns allowed=true if Upstash is not configured.
 */
export async function checkRateLimit(identifier: string): Promise<RateLimitResult> {
  const limiter = getRateLimiter()
  if (!limiter) {
    // Upstash not configured — fail open
    return { allowed: true, limit: 60, remaining: 60, reset: Date.now() + 60_000 }
  }

  try {
    const { success, limit, remaining, reset } = await limiter.limit(identifier)
    return { allowed: success, limit, remaining, reset }
  } catch (err) {
    // If Redis is unavailable, fail open rather than blocking all requests
    console.warn('Rate limit check failed (Redis unavailable), failing open:', err)
    return { allowed: true, limit: 60, remaining: 60, reset: Date.now() + 60_000 }
  }
}

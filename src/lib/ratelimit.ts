import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Singleton Redis client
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
 * Returns a sliding-window rate limiter: 60 requests per 60 seconds per IP.
 * Returns null if Upstash is not configured (fails open).
 */
function getRateLimiter(): Ratelimit | null {
  const client = getRedis()
  if (!client) return null

  if (!ratelimiter) {
    ratelimiter = new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(60, '60 s'),
      analytics: true,
      prefix: 'aximind:rl:chat',
    })
  }
  return ratelimiter
}

export interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number // unix ms timestamp when the window resets
}

/**
 * Check the rate limit for a given IP address.
 * Always returns success=true if Upstash is not configured (fail-open).
 */
export async function checkRateLimit(ip: string): Promise<RateLimitResult> {
  const limiter = getRateLimiter()
  if (!limiter) {
    // Upstash not configured — fail open
    return { success: true, limit: 60, remaining: 60, reset: Date.now() + 60_000 }
  }

  try {
    const { success, limit, remaining, reset } = await limiter.limit(ip)
    return { success, limit, remaining, reset }
  } catch (err) {
    // If Redis is unreachable, fail open rather than blocking all users
    console.warn('[RateLimit] Redis unavailable, failing open:', err)
    return { success: true, limit: 60, remaining: 60, reset: Date.now() + 60_000 }
  }
}

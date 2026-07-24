import IORedis from 'ioredis'

let connection: IORedis | null = null

/**
 * Returns a singleton ioredis connection.
 * Requires a standard Redis TLS URL in REDIS_URL env var
 * (e.g. rediss://:password@host:port).
 *
 * If REDIS_URL is not set, returns null and the queue will
 * fall back to synchronous execution.
 */
export function getRedisConnection(): IORedis | null {
  if (connection) return connection

  const url = process.env.REDIS_URL
  if (!url) {
    console.warn('[Queue] REDIS_URL not set — BullMQ disabled, falling back to sync execution')
    return null
  }

  try {
    connection = new IORedis(url, {
      tls: url.startsWith('rediss://') ? {} : undefined,
      maxRetriesPerRequest: null, // Required by BullMQ
      enableReadyCheck: false,
      lazyConnect: true,
    })

    connection.on('error', (err) => {
      console.error('[Queue] Redis connection error:', err.message)
    })
  } catch (err: any) {
    console.error('[Queue] Failed to create Redis connection:', err.message)
    connection = null
  }

  return connection
}

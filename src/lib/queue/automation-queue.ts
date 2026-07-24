import { Queue } from 'bullmq'
import { getRedisConnection } from './connection'

export interface AutomationJob {
  automationId: string
  workspaceId: string
  triggerType: string
  triggerData: any
  actionType: string
  actionConfig: any
}

const QUEUE_NAME = 'automations'
let queue: any = null

function getQueue(): any {
  if (queue) return queue

  const conn = getRedisConnection()
  if (!conn) return null

  queue = new Queue<AutomationJob>(QUEUE_NAME, {
    connection: conn as any,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: { count: 100 },
      removeOnFail:    { count: 50 },
    },
  })

  return queue
}

/**
 * Enqueue an automation job for background processing.
 * Returns true if enqueued, false if Redis is unavailable (caller should execute sync).
 */
export async function enqueueAutomation(params: AutomationJob): Promise<boolean> {
  const q = getQueue()
  if (!q) return false

  try {
    const jobId = `automation-${params.triggerType}-${params.automationId}-${params.triggerData?.id || Date.now()}`
    await q.add('run', params, { jobId })
    return true
  } catch (err: any) {
    console.error('[Queue] Failed to enqueue automation:', err.message)
    return false
  }
}

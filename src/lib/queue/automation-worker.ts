/**
 * Automation Worker
 * Run this standalone process to process queued automation jobs:
 *   node -r ts-node/register src/lib/queue/automation-worker.ts
 *
 * Or add to package.json scripts:
 *   "worker": "tsx src/lib/queue/automation-worker.ts"
 */
import { Worker } from 'bullmq'
import { getRedisConnection } from './connection'
import { executeAutomation } from '../automation/engine'
import type { AutomationJob } from './automation-queue'

const QUEUE_NAME = 'automations'

export function startAutomationWorker() {
  const conn = getRedisConnection()
  if (!conn) {
    console.warn('[Worker] Redis not configured — automation worker not started')
    return null
  }

  const worker = new Worker<AutomationJob>(
    QUEUE_NAME,
    async (job) => {
      console.log(`[Worker] Processing job ${job.id}: ${job.data.actionType} for automation ${job.data.automationId}`)

      const result = await executeAutomation({
        automationId: job.data.automationId,
        workspaceId:  job.data.workspaceId,
        triggerType:  job.data.triggerType,
        triggerData:  job.data.triggerData,
        actionType:   job.data.actionType,
        actionConfig: job.data.actionConfig,
      })

      if (!result.success) {
        throw new Error(result.error || 'Automation execution failed')
      }

      return result
    },
    {
      connection: conn as any,
      concurrency: 5,
    }
  )

  worker.on('completed', (job, result) => {
    console.log(`[Worker] ✅ Job ${job.id} completed:`, result)
  })

  worker.on('failed', (job, err) => {
    console.error(`[Worker] ❌ Job ${job?.id} failed (attempt ${job?.attemptsMade}):`, err.message)
  })

  worker.on('error', (err) => {
    console.error('[Worker] Worker error:', err.message)
  })

  console.log(`[Worker] 🚀 Automation worker started — listening on queue "${QUEUE_NAME}"`)
  return worker
}

// Auto-start when run directly
if (require.main === module) {
  startAutomationWorker()
}

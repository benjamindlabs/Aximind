import { createClient } from '@/lib/supabase/server'
import { enqueueAutomation } from '@/lib/queue/automation-queue'
import { sendEmailAction } from '@/lib/automation/email-hook'
import { sendSlackAction } from '@/lib/automation/slack-hook'

export interface Automation {
  id: string
  workspace_id: string
  name: string
  trigger_type: string
  trigger_config: any
  action_type: string
  action_config: any
  is_active: boolean
}

// ── Security: only these table names are permitted in updateStatusAction ──────
const ALLOWED_ENTITY_TYPES = ['contacts', 'leads', 'deals', 'tasks'] as const

// Check triggers and enqueue (or synchronously execute) matching automations
export async function checkTriggers(triggerType: string, data: any) {
  const supabase = await createClient()

  const { data: automations } = await supabase
    .from('automations')
    .select('*')
    .eq('trigger_type', triggerType)
    .eq('is_active', true)

  if (!automations || automations.length === 0) return

  for (const automation of automations) {
    let shouldTrigger = true

    if (automation.trigger_config) {
      const config = automation.trigger_config

      switch (triggerType) {
        case 'deal_stage_changed':
          if (config.stage_name && data.stage_name !== config.stage_name) shouldTrigger = false
          break
        case 'lead_created':
          if (config.priority && data.priority !== config.priority) shouldTrigger = false
          break
        case 'task_overdue':
          if (config.days && data.days_overdue < config.days) shouldTrigger = false
          break
      }
    }

    if (!shouldTrigger) continue

    const jobParams = {
      automationId: automation.id,
      workspaceId:  automation.workspace_id,
      triggerType,
      triggerData:  data,
      actionType:   automation.action_type,
      actionConfig: automation.action_config,
    }

    // Try to enqueue — fall back to sync execution if Redis is unavailable
    const enqueued = await enqueueAutomation(jobParams)
    if (!enqueued) {
      await executeAutomation(jobParams)
    }
  }
}

// Execute an automation action (called by worker or directly as fallback)
export async function executeAutomation(params: {
  automationId: string
  workspaceId: string
  triggerType: string
  triggerData: any
  actionType: string
  actionConfig: any
}) {
  const supabase = await createClient()
  const { automationId, workspaceId, triggerType, triggerData, actionType, actionConfig } = params

  let success = false
  let result  = null
  let error   = null

  try {
    switch (actionType) {
      case 'create_task':
        result  = await createTaskAction(workspaceId, actionConfig, triggerData)
        success = true
        break
      case 'send_notification':
        result  = await sendNotificationAction(workspaceId, actionConfig, triggerData)
        success = true
        break
      case 'update_status':
        result  = await updateStatusAction(workspaceId, actionConfig, triggerData)
        success = true
        break
      case 'send_email':
        result  = await sendEmailAction(actionConfig, triggerData, workspaceId)
        success = (result as any)?.success ?? false
        if (!success) throw new Error((result as any)?.message || 'Email action failed')
        break
      case 'send_slack':
        result  = await sendSlackAction(actionConfig, triggerData, workspaceId)
        success = (result as any)?.success ?? false
        if (!success) throw new Error((result as any)?.message || 'Slack action failed')
        break
    }
  } catch (err: any) {
    error   = err.message
    success = false
  }

  // Log the execution
  await supabase.from('automation_logs').insert({
    automation_id: automationId,
    workspace_id:  workspaceId,
    trigger_type:  triggerType,
    trigger_data:  triggerData,
    action_type:   actionType,
    action_result: result,
    status:        success ? 'success' : 'failed',
    error_message: error,
  })

  return { success, result, error }
}

// ── Action: Create Task ───────────────────────────────────────────────────────
async function createTaskAction(workspaceId: string, config: any, triggerData: any) {
  const supabase = await createClient()

  const title   = config.title_template?.replace(/\{(.*?)\}/g, (_: string, key: string) => triggerData[key] || '') || config.title
  const dueDate = config.due_days ? new Date(Date.now() + config.due_days * 86_400_000).toISOString() : null

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      workspace_id: workspaceId,
      title,
      description:  config.description || null,
      priority:     config.priority || 'medium',
      status:       'pending',
      due_date:     dueDate,
    })
    .select()
    .single()

  if (error) throw error
  return { task: data, message: `Task "${title}" created` }
}

// ── Action: Send Notification (real DB insert) ────────────────────────────────
async function sendNotificationAction(workspaceId: string, config: any, triggerData: any) {
  const supabase = await createClient()

  const title   = config.title_template?.replace(/\{(.*?)\}/g, (_: string, key: string) => triggerData[key] || '') || config.title || 'Automation Alert'
  const message = config.message_template?.replace(/\{(.*?)\}/g, (_: string, key: string) => triggerData[key] || '') || config.message || ''
  const type    = (config.notification_type as 'task_due' | 'deal_stage_change' | 'lead_assigned' | 'mention' | 'system') || 'system'
  const link    = config.link || triggerData.link || null

  // Fetch all workspace members to notify
  const { data: members } = await supabase
    .from('workspace_members')
    .select('user_id')
    .eq('workspace_id', workspaceId)

  if (!members || members.length === 0) {
    console.warn(`[Engine] No workspace members found for workspace ${workspaceId}`)
    return { sent: false, message: 'No recipients found' }
  }

  const notifications = members.map(({ user_id }) => ({
    workspace_id: workspaceId,
    user_id,
    type,
    title,
    message,
    link,
  }))

  const { error } = await supabase.from('notifications').insert(notifications)
  if (error) throw error

  return { sent: true, recipientCount: members.length, title, message }
}

// ── Action: Update Status (with entity_type allowlist) ────────────────────────
async function updateStatusAction(workspaceId: string, config: any, triggerData: any) {
  const supabase = await createClient()

  const { entity_type, entity_id_field, status_field, status_value } = config

  // Security: validate entity_type against allowlist
  if (!ALLOWED_ENTITY_TYPES.includes(entity_type)) {
    console.error(`[Engine] Invalid entity_type blocked: "${entity_type}"`)
    return { success: false, error: `Invalid entity type: "${entity_type}". Must be one of: ${ALLOWED_ENTITY_TYPES.join(', ')}` }
  }

  if (!entity_type || !entity_id_field || !triggerData[entity_id_field]) {
    throw new Error('Missing entity info for status update')
  }

  const { error } = await supabase
    .from(entity_type)
    .update({ [status_field]: status_value })
    .eq('id', triggerData[entity_id_field])
    .eq('workspace_id', workspaceId)

  if (error) throw error

  return { message: `Updated ${entity_type} status to ${status_value}` }
}

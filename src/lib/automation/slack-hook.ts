import { sendSlackNotification, buildSlackBlocks } from '@/lib/integrations/slack'
import { createClient } from '@/lib/supabase/server'

export interface SlackActionConfig {
  message_template: string
  integration_id?: string  // specific integration row id
}

/**
 * Interpolate {variable} placeholders with entity data.
 */
function interpolate(template: string, entity: Record<string, any>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    entity[key] !== undefined && entity[key] !== null ? String(entity[key]) : '',
  )
}

/**
 * Called by the automation engine when action_type === 'send_slack'.
 * Retrieves the workspace's Slack webhook URL from the integrations table.
 */
export async function sendSlackAction(
  config: SlackActionConfig,
  entity: Record<string, any>,
  workspaceId: string,
): Promise<{ success: boolean; message: string }> {
  const supabase = await createClient()

  // Build query for Slack integration
  let query = supabase
    .from('integrations')
    .select('id, config')
    .eq('workspace_id', workspaceId)
    .eq('type', 'slack')
    .eq('is_active', true)

  if (config.integration_id) {
    query = query.eq('id', config.integration_id)
  }

  const { data: integrations, error } = await query.limit(1).single()

  if (error || !integrations) {
    return { success: false, message: 'No active Slack integration found for this workspace' }
  }

  const webhookUrl = integrations.config?.webhook_url
  if (!webhookUrl) {
    return { success: false, message: 'Slack integration has no webhook URL configured' }
  }

  const message = interpolate(config.message_template || '🔔 AXIMIND Automation triggered', entity)

  // Build rich blocks
  const entityLabel = entity.title || entity.first_name
    ? `${entity.first_name || ''} ${entity.last_name || ''} ${entity.title || ''}`.trim()
    : 'Entity'

  const blocks = buildSlackBlocks(
    '🤖 AXIMIND Automation',
    message,
    entityLabel ? [{ label: 'Record', value: entityLabel }] : undefined,
  )

  const result = await sendSlackNotification(webhookUrl, message, blocks)

  if (result.success) {
    return { success: true, message: `Slack notification sent to workspace integration` }
  } else {
    return { success: false, message: result.error || 'Slack send failed' }
  }
}

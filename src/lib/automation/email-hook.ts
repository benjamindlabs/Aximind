import { sendEmail } from '@/lib/email/send'
import { welcomeEmail, leadNotification, taskReminder, dealStageChange } from '@/lib/email/templates'

export interface EmailActionConfig {
  subject: string
  body_template?: string
  recipient: 'lead_email' | 'assigned_user' | 'specific_email'
  specific_email?: string
  email_type?: 'welcome' | 'lead_notification' | 'task_reminder' | 'deal_stage_change' | 'custom'
}

/**
 * Interpolate {variable} placeholders in a template string using entity data.
 */
function interpolate(template: string, entity: Record<string, any>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    return entity[key] !== undefined && entity[key] !== null ? String(entity[key]) : ''
  })
}

/**
 * Determine the recipient email address from action config + entity data.
 */
function resolveRecipient(config: EmailActionConfig, entity: Record<string, any>): string | null {
  switch (config.recipient) {
    case 'lead_email':
      return entity.email || entity.lead_email || null
    case 'specific_email':
      return config.specific_email || null
    case 'assigned_user':
      return entity.assigned_user_email || entity.owner_email || null
    default:
      return entity.email || null
  }
}

/**
 * Build the HTML body for the email action.
 */
function buildEmailBody(config: EmailActionConfig, entity: Record<string, any>): string {
  // Use a template shorthand if configured
  switch (config.email_type) {
    case 'welcome':
      return welcomeEmail(
        `${entity.first_name || ''} ${entity.last_name || ''}`.trim() || 'there',
        entity.email || '',
      )
    case 'lead_notification':
      return leadNotification(
        `${entity.first_name || ''} ${entity.last_name || ''}`.trim() || 'Unknown',
        entity.email || '',
        entity.source || 'Direct',
      )
    case 'task_reminder':
      return taskReminder(
        entity.title || entity.task_title || 'Task',
        entity.due_date || '',
        entity.assigned_to || '',
      )
    case 'deal_stage_change':
      return dealStageChange(
        entity.title || entity.deal_name || 'Deal',
        entity.stage || entity.new_stage || '',
        entity.owner || '',
      )
    default: {
      // Custom body with variable interpolation
      const body = interpolate(config.body_template || '', entity)
      return `<div style="font-family:sans-serif;font-size:14px;color:#374151;line-height:1.6;">${body}</div>`
    }
  }
}

/**
 * Called by the automation engine when action_type === 'send_email'.
 */
export async function sendEmailAction(
  config: EmailActionConfig,
  entity: Record<string, any>,
  _workspaceId: string,
): Promise<{ success: boolean; message: string }> {
  const to = resolveRecipient(config, entity)

  if (!to) {
    console.warn('[EmailAction] Could not resolve recipient email')
    return { success: false, message: 'No recipient email resolved' }
  }

  const subject = interpolate(config.subject || 'Notification from AXIMIND', entity)
  const html    = buildEmailBody(config, entity)

  const result = await sendEmail(to, subject, html)

  if (result.success) {
    return { success: true, message: `Email sent to ${to} (id: ${result.id})` }
  } else {
    return { success: false, message: result.error || 'Email send failed' }
  }
}

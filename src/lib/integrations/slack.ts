import { IncomingWebhook } from '@slack/webhook'

export interface SlackBlock {
  type: string
  [key: string]: any
}

export interface SendSlackResult {
  success: boolean
  error?: string
}

/**
 * Send a message to a Slack channel via an Incoming Webhook.
 *
 * @param webhookUrl  The Slack webhook URL (stored in integrations table)
 * @param message     Plain-text fallback message
 * @param blocks      Optional rich Block Kit blocks for advanced formatting
 */
export async function sendSlackNotification(
  webhookUrl: string,
  message: string,
  blocks?: SlackBlock[],
): Promise<SendSlackResult> {
  try {
    if (!webhookUrl) {
      throw new Error('Slack webhook URL is required')
    }

    const webhook = new IncomingWebhook(webhookUrl)

    const payload: any = { text: message }
    if (blocks && blocks.length > 0) {
      payload.blocks = blocks
    }

    await webhook.send(payload)
    console.log('[Slack] Notification sent successfully')
    return { success: true }
  } catch (err: any) {
    const msg = err?.message || 'Unknown Slack error'
    console.error('[Slack] Send error:', msg)
    return { success: false, error: msg }
  }
}

/**
 * Build a rich notification block for CRM events.
 */
export function buildSlackBlocks(
  title: string,
  message: string,
  fields?: { label: string; value: string }[],
  color = '#6366f1',
): SlackBlock[] {
  const blocks: SlackBlock[] = [
    {
      type: 'header',
      text: { type: 'plain_text', text: title, emoji: true },
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: message },
    },
  ]

  if (fields && fields.length > 0) {
    blocks.push({
      type: 'section',
      fields: fields.map(f => ({
        type: 'mrkdwn',
        text: `*${f.label}*\n${f.value}`,
      })),
    })
  }

  blocks.push({ type: 'divider' })

  return blocks
}

import emailjs from '@emailjs/browser'

export interface SendEmailResult {
  success: boolean
  message: string
  id?: string
  error?: string
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>?/gm, '').trim()
}

/**
 * Send an email via EmailJS client / REST API.
 *
 * @param to       Recipient email address or array of addresses
 * @param subject  Email subject line
 * @param html     Email body content (HTML string)
 */
export async function sendEmail(
  to: string | string[],
  subject: string,
  html: string,
): Promise<SendEmailResult> {
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY
  const privateKey = process.env.EMAILJS_PRIVATE_KEY
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID

  if (!serviceId || serviceId === 'your_service_id') {
    const errorMsg = 'EmailJS Service ID is not configured in .env.local'
    console.error('[EmailJS]', errorMsg)
    return { success: false, message: errorMsg, error: errorMsg }
  }

  if (!templateId || templateId === 'your_template_id') {
    const errorMsg = 'EmailJS Template ID is not configured in .env.local'
    console.error('[EmailJS]', errorMsg)
    return { success: false, message: errorMsg, error: errorMsg }
  }

  if (!publicKey || publicKey === 'user_xxxxxxxxxxxxx') {
    const errorMsg = 'EmailJS Public Key is not configured in .env.local'
    console.error('[EmailJS]', errorMsg)
    return { success: false, message: errorMsg, error: errorMsg }
  }

  const recipient = Array.isArray(to) ? to.join(', ') : to
  const templateParams = {
    to_email: recipient,
    subject,
    message_html: html,
    message_text: stripHtml(html),
  }

  try {
    // If running in browser context, use @emailjs/browser SDK
    if (typeof window !== 'undefined') {
      const response = await emailjs.send(
        serviceId,
        templateId,
        templateParams,
        publicKey
      )
      console.log('[EmailJS] Sent successfully via browser SDK:', response.status, response.text)
      return {
        success: true,
        message: `Email sent to ${recipient}`,
        id: `emailjs-${Date.now()}`,
      }
    }

    // Server-side (Node.js / Next.js API Routes): Use EmailJS REST API endpoint
    const payload: Record<string, any> = {
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: templateParams,
    }

    if (privateKey && privateKey !== 'service_xxxxxxxxxxxxx') {
      payload.accessToken = privateKey
    }

    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const errText = await res.text()
      console.error('[EmailJS] REST API error response:', res.status, errText)
      return {
        success: false,
        message: `EmailJS API error (${res.status}): ${errText}`,
        error: errText,
      }
    }

    console.log('[EmailJS] Sent successfully via REST API to:', recipient)
    return {
      success: true,
      message: `Email sent to ${recipient}`,
      id: `emailjs-${Date.now()}`,
    }
  } catch (err: any) {
    const errorMsg = err?.message || 'Unknown EmailJS error'
    console.error('[EmailJS] Send error:', errorMsg)
    return { success: false, message: errorMsg, error: errorMsg }
  }
}

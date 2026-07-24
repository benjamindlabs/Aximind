// ── Email Templates ────────────────────────────────────────────────────────
// All templates return an HTML string styled for email clients.

const baseStyle = `
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  background: #f4f5f7;
  margin: 0; padding: 0;
`

const cardStyle = `
  background: #ffffff;
  border-radius: 12px;
  padding: 36px 40px;
  max-width: 560px;
  margin: 40px auto;
  box-shadow: 0 4px 24px rgba(0,0,0,0.08);
`

const headingStyle = `
  font-size: 22px;
  font-weight: 700;
  color: #111827;
  margin: 0 0 8px 0;
`

const subTextStyle = `
  font-size: 14px;
  color: #6b7280;
  line-height: 1.6;
  margin: 0 0 24px 0;
`

const badgeStyle = (color: string) => `
  display: inline-block;
  background: ${color};
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 20px;
  margin-bottom: 20px;
`

const dividerStyle = `
  border: none;
  border-top: 1px solid #e5e7eb;
  margin: 24px 0;
`

const footerStyle = `
  font-size: 12px;
  color: #9ca3af;
  text-align: center;
  margin-top: 32px;
`

const buttonStyle = `
  display: inline-block;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  padding: 12px 28px;
  border-radius: 8px;
  text-decoration: none;
  margin-top: 8px;
`

function emailShell(content: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AXIMIND</title>
</head>
<body style="${baseStyle}">
  <div style="${cardStyle}">
    <!-- Logo -->
    <div style="text-align:center;margin-bottom:28px;">
      <span style="font-size:18px;font-weight:800;letter-spacing:0.08em;color:#111827;">
        AXI<span style="background:linear-gradient(135deg,#6366f1,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">MIND</span>
      </span>
    </div>
    ${content}
    <hr style="${dividerStyle}" />
    <p style="${footerStyle}">
      Sent by AXIMIND CRM &mdash; <a href="#" style="color:#6366f1;text-decoration:none;">Unsubscribe</a>
    </p>
  </div>
</body>
</html>`
}

// ── Welcome Email (new lead) ───────────────────────────────────────────────
export function welcomeEmail(name: string, email: string): string {
  return emailShell(`
    <div style="${badgeStyle('#10b981')}">🎉 Welcome</div>
    <h1 style="${headingStyle}">Welcome to AXIMIND, ${name}!</h1>
    <p style="${subTextStyle}">
      We're excited to have you on board. Your account has been created and you're ready to start
      managing your pipeline, contacts, and deals — all in one place.
    </p>
    <p style="${subTextStyle}">
      If you have any questions, just reply to this email — we're here to help.
    </p>
    <a href="https://aximind.com/dashboard" style="${buttonStyle}">
      Go to Dashboard →
    </a>
    <p style="font-size:12px;color:#9ca3af;margin-top:20px;">
      Signed up with: ${email}
    </p>
  `)
}

// ── Lead Notification (sales team) ────────────────────────────────────────
export function leadNotification(name: string, email: string, source: string): string {
  return emailShell(`
    <div style="${badgeStyle('#6366f1')}">🎯 New Lead</div>
    <h1 style="${headingStyle}">New Lead Captured</h1>
    <p style="${subTextStyle}">
      A new lead has just been added to your AXIMIND workspace. Here are the details:
    </p>
    <table style="width:100%;font-size:14px;border-collapse:collapse;margin-bottom:20px;">
      <tr>
        <td style="padding:8px 0;color:#6b7280;width:100px;">Name</td>
        <td style="padding:8px 0;font-weight:600;color:#111827;">${name}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#6b7280;">Email</td>
        <td style="padding:8px 0;font-weight:600;color:#111827;">${email}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#6b7280;">Source</td>
        <td style="padding:8px 0;font-weight:600;color:#111827;">${source || 'Direct'}</td>
      </tr>
    </table>
    <a href="https://aximind.com/leads" style="${buttonStyle}">
      View Lead →
    </a>
  `)
}

// ── Task Reminder ──────────────────────────────────────────────────────────
export function taskReminder(taskTitle: string, dueDate: string, assignee: string): string {
  const formattedDate = dueDate ? new Date(dueDate).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  }) : 'Not set'

  return emailShell(`
    <div style="${badgeStyle('#f59e0b')}">⏰ Task Reminder</div>
    <h1 style="${headingStyle}">You have an upcoming task</h1>
    <p style="${subTextStyle}">
      This is a reminder that the following task is due soon:
    </p>
    <div style="background:#fef9f0;border:1px solid #fde68a;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="font-size:16px;font-weight:700;color:#111827;margin:0 0 6px 0;">${taskTitle}</p>
      <p style="font-size:13px;color:#6b7280;margin:0;">Due: <strong>${formattedDate}</strong></p>
      ${assignee ? `<p style="font-size:13px;color:#6b7280;margin:4px 0 0;">Assigned to: <strong>${assignee}</strong></p>` : ''}
    </div>
    <a href="https://aximind.com/tasks" style="${buttonStyle}">
      View Task →
    </a>
  `)
}

// ── Deal Stage Change ──────────────────────────────────────────────────────
export function dealStageChange(dealName: string, newStage: string, owner: string): string {
  const stageColors: Record<string, string> = {
    'Lead':          '#6b7280',
    'Qualified':     '#3b82f6',
    'Proposal':      '#8b5cf6',
    'Negotiation':   '#f59e0b',
    'Closed Won':    '#10b981',
    'Closed Lost':   '#ef4444',
  }
  const stageColor = stageColors[newStage] || '#6366f1'

  return emailShell(`
    <div style="${badgeStyle(stageColor)}">💼 Deal Update</div>
    <h1 style="${headingStyle}">Deal Stage Changed</h1>
    <p style="${subTextStyle}">
      A deal in your pipeline has moved to a new stage.
    </p>
    <table style="width:100%;font-size:14px;border-collapse:collapse;margin-bottom:20px;">
      <tr>
        <td style="padding:8px 0;color:#6b7280;width:120px;">Deal</td>
        <td style="padding:8px 0;font-weight:600;color:#111827;">${dealName}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#6b7280;">New Stage</td>
        <td style="padding:8px 0;">
          <span style="background:${stageColor}20;color:${stageColor};font-weight:600;font-size:12px;padding:3px 10px;border-radius:20px;">
            ${newStage}
          </span>
        </td>
      </tr>
      ${owner ? `<tr>
        <td style="padding:8px 0;color:#6b7280;">Owner</td>
        <td style="padding:8px 0;font-weight:600;color:#111827;">${owner}</td>
      </tr>` : ''}
    </table>
    <a href="https://aximind.com/deals" style="${buttonStyle}">
      View Deal →
    </a>
  `)
}

/**
 * AI confirmation utility.
 * Determines which tool calls require user confirmation before execution.
 */

const WRITE_TOOLS = new Set([
  'createContact',
  'create_contact',
  'createLead',
  'create_lead',
  'createTask',
  'create_task',
  'createActivity',
  'create_activity',
  'updateDealStage',
  'update_deal_stage',
  'markTaskComplete',
  'mark_task_complete',
  'updateLeadStatus',
  'update_lead_status',
])

export function requiresConfirmation(toolName: string): boolean {
  return WRITE_TOOLS.has(toolName)
}

export function formatConfirmationMessage(toolName: string, args: any): string {
  const name = toolName.replace(/_([a-z])/g, (_, l) => l.toUpperCase())

  switch (name) {
    case 'createContact': {
      const displayName = [args.first_name, args.last_name].filter(Boolean).join(' ') || 'unnamed'
      const email = args.email ? ` (${args.email})` : ''
      return `I'm about to **create a new contact** named **${displayName}**${email}. Shall I proceed?`
    }
    case 'createLead': {
      const title = args.title || args.name || 'unnamed'
      return `I'm about to **create a new lead** titled **"${title}"**. Shall I proceed?`
    }
    case 'createTask': {
      const title = args.title || 'unnamed'
      const priority = args.priority ? ` with ${args.priority} priority` : ''
      return `I'm about to **create a task** titled **"${title}"**${priority}. Shall I proceed?`
    }
    case 'createActivity': {
      const type = args.type || 'activity'
      const title = args.title || 'untitled'
      return `I'm about to **log a ${type}** — "${title}". Shall I proceed?`
    }
    case 'updateDealStage': {
      const stage = args.stage_name || args.stage_id || 'new stage'
      return `I'm about to **move a deal to "${stage}"**. Shall I proceed?`
    }
    case 'markTaskComplete': {
      return `I'm about to **mark a task as complete**. Shall I proceed?`
    }
    case 'updateLeadStatus': {
      const status = args.status || 'new status'
      return `I'm about to **update the lead status to "${status}"**. Shall I proceed?`
    }
    default:
      return `I'm about to perform **${toolName}** with the provided details. Shall I proceed?`
  }
}

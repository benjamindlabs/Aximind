'use server'

import { checkTriggers } from './engine'

export async function triggerAutomationAction(triggerType: string, data: any) {
  try {
    await checkTriggers(triggerType, data)
    return { success: true }
  } catch (error) {
    console.error('Automation action error:', error)
    return { success: false, error }
  }
}

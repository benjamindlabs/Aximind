import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

const KEYS_FILE_PATH = path.join(process.cwd(), 'api-keys.json')

interface ApiKeyMapping {
  key: string
  workspace_id: string
  name: string
  created_at: string
}

function loadKeys(): ApiKeyMapping[] {
  try {
    if (fs.existsSync(KEYS_FILE_PATH)) {
      const data = fs.readFileSync(KEYS_FILE_PATH, 'utf8')
      return JSON.parse(data)
    }
  } catch (err) {
    console.error('Error loading API keys:', err)
  }
  return []
}

function saveKeys(keys: ApiKeyMapping[]): void {
  try {
    fs.writeFileSync(KEYS_FILE_PATH, JSON.stringify(keys, null, 2), 'utf8')
  } catch (err) {
    console.error('Error saving API keys:', err)
  }
}

export function validateApiKey(key: string): string | null {
  if (!key) return null
  const keys = loadKeys()
  const mapping = keys.find((k) => k.key === key)
  return mapping ? mapping.workspace_id : null
}

export function createApiKey(workspaceId: string, name: string): string {
  const keys = loadKeys()
  
  // Generate a secure API key
  const randomBytes = crypto.randomBytes(24).toString('hex')
  const key = `ax_live_${randomBytes}`

  const newKey: ApiKeyMapping = {
    key,
    workspace_id: workspaceId,
    name,
    created_at: new Date().toISOString(),
  }

  keys.push(newKey)
  saveKeys(keys)
  
  return key
}

export function listApiKeys(): ApiKeyMapping[] {
  return loadKeys()
}

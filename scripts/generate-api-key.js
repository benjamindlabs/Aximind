const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const KEYS_FILE_PATH = path.join(__dirname, '../api-keys.json');

const workspaceId = process.argv[2];
const name = process.argv[3] || 'Public Lead Capture Integration';

if (!workspaceId) {
  console.error('❌ Error: Workspace ID is required.');
  console.log('Usage: node scripts/generate-api-key.js <workspace_id> [name]');
  process.exit(1);
}

function loadKeys() {
  try {
    if (fs.existsSync(KEYS_FILE_PATH)) {
      const data = fs.readFileSync(KEYS_FILE_PATH, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading API keys:', err);
  }
  return [];
}

function saveKeys(keys) {
  try {
    fs.writeFileSync(KEYS_FILE_PATH, JSON.stringify(keys, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving API keys:', err);
  }
}

const keys = loadKeys();
const randomBytes = crypto.randomBytes(24).toString('hex');
const key = `ax_live_${randomBytes}`;

keys.push({
  key,
  workspace_id: workspaceId,
  name,
  created_at: new Date().toISOString()
});

saveKeys(keys);

console.log('==================================================');
console.log('✅ API Key generated successfully!');
console.log('Workspace ID: ', workspaceId);
console.log('Name:         ', name);
console.log('API Key:      ', key);
console.log('==================================================');

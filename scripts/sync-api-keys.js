const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const KEYS_FILE_PATH = path.join(__dirname, '../api-keys.json');

async function syncKeys() {
  if (!fs.existsSync(KEYS_FILE_PATH)) {
    console.log('No api-keys.json found.');
    return;
  }
  const keys = JSON.parse(fs.readFileSync(KEYS_FILE_PATH, 'utf8'));
  for (const k of keys) {
    const keyHash = crypto.createHash('sha256').update(k.key).digest('hex');
    const { error } = await supabase.from('api_keys').upsert({
      workspace_id: k.workspace_id,
      name: k.name,
      key_hash: keyHash,
      key_prefix: k.key.substring(0, 12),
      status: 'active'
    }, { onConflict: 'key_hash' });
    
    if (error) {
      console.error('Error inserting key:', k.name, error);
    } else {
      console.log('✅ Synced key:', k.name);
    }
  }
}

syncKeys();

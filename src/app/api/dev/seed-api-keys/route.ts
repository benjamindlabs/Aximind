import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import crypto from 'crypto'

// DEV-ONLY endpoint — seeds api-keys.json hashes into the api_keys table.
// Blocked in production. No user session required.
export async function POST() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Only available in development' }, { status: 403 })
  }

  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const keysToSeed = [
    {
      key: 'ax_live_7c98f88fa31c4030b22274ce290e3813780fcfeb14a7ecb2',
      workspace_id: '1cb8ce30-dfc5-406e-a95a-f1611fdc5555',
      name: 'AXIMIND Integration',
    },
  ]

  const results = []

  for (const k of keysToSeed) {
    const keyHash = crypto.createHash('sha256').update(k.key).digest('hex')
    const keyPrefix = k.key.substring(0, 12)

    const { error } = await supabaseAdmin
      .from('api_keys')
      .upsert(
        {
          workspace_id: k.workspace_id,
          name: k.name,
          key_hash: keyHash,
          key_prefix: keyPrefix,
          status: 'active',
        },
        { onConflict: 'key_hash' }
      )

    if (error) {
      results.push({ name: k.name, success: false, error: error.message })
    } else {
      results.push({ name: k.name, success: true, key_prefix: keyPrefix, key_hash: keyHash })
    }
  }

  return NextResponse.json({ seeded: results })
}

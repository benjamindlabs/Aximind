import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import crypto from 'crypto'
import { withMoesif } from '@/lib/with-moesif'
import { trackEvent } from '@/lib/posthog'

// Initialize Supabase admin client (service role — no cookie auth needed)
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

// Generate a new API key
function generateApiKey(): { key: string; hash: string; prefix: string } {
  const random = crypto.randomBytes(32).toString('hex')
  const prefix = 'ax_live_'
  const key = `${prefix}${random}`
  const hash = crypto.createHash('sha256').update(key).digest('hex')
  return { key, hash, prefix }
}

// GET: List all API keys for the workspace
export async function GET(req: NextRequest) {
  return withMoesif(req, async (request: NextRequest) => {
    try {
      // Use SSR client that reads session from cookies
      const supabase = await createClient()
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }

      // Get user's workspace
      const { data: workspaceMember, error: workspaceError } = await supabaseAdmin
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', user.id)
        .single()

      if (workspaceError || !workspaceMember) {
        return NextResponse.json({ error: 'No workspace found' }, { status: 404 })
      }

      // Fetch API keys for this workspace
      const { data: keys, error: keysError } = await supabaseAdmin
        .from('api_keys')
        .select('id, name, key_prefix, status, last_used_at, expires_at, created_at')
        .eq('workspace_id', workspaceMember.workspace_id)
        .order('created_at', { ascending: false })

      if (keysError) {
        console.error('Error fetching keys:', keysError)
        return NextResponse.json({ error: keysError.message }, { status: 500 })
      }

      return NextResponse.json({ 
        success: true,
        keys: keys || [],
        workspace_id: workspaceMember.workspace_id
      })
      
    } catch (error) {
      console.error('GET /api/workspace/keys error:', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}

// POST: Create a new API key
export async function POST(req: NextRequest) {
  return withMoesif(req, async (request: NextRequest) => {
    try {
      // Use SSR client that reads session from cookies
      const supabase = await createClient()
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }

      // Parse request body
      const body = await request.json()
      const { name, expiresIn } = body

      if (!name || name.trim() === '') {
        return NextResponse.json({ error: 'Name is required' }, { status: 400 })
      }

      // Get user's workspace
      const { data: workspaceMember, error: workspaceError } = await supabaseAdmin
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', user.id)
        .single()

      if (workspaceError || !workspaceMember) {
        return NextResponse.json({ error: 'No workspace found' }, { status: 404 })
      }

      // Generate new key
      const { key, hash, prefix } = generateApiKey()

      // Calculate expiration (default: never expires)
      let expiresAt = null
      if (expiresIn && expiresIn > 0) {
        expiresAt = new Date()
        expiresAt.setDate(expiresAt.getDate() + expiresIn)
      }

      // Save to database
      const { data: apiKey, error: insertError } = await supabaseAdmin
        .from('api_keys')
        .insert({
          workspace_id: workspaceMember.workspace_id,
          name: name.trim(),
          key_hash: hash,
          key_prefix: prefix,
          status: 'active',
          expires_at: expiresAt,
          created_by: user.id,
        })
        .select()
        .single()

      if (insertError) {
        console.error('Error inserting key:', insertError)
        return NextResponse.json({ error: insertError.message }, { status: 500 })
      }

      // Track in PostHog
      trackEvent('api_key_generated', {
        key_id: apiKey.id,
        name: name.trim(),
        workspace_id: workspaceMember.workspace_id,
        expires_in: expiresIn || 'never'
      })

      // Return the FULL key only once (user must copy it)
      return NextResponse.json({
        success: true,
        api_key: key, // Full key - only shown once!
        key_id: apiKey.id,
        name: apiKey.name,
        prefix: apiKey.key_prefix,
        expires_at: apiKey.expires_at,
        created_at: apiKey.created_at,
        warning: '⚠️ Save this key now. It will not be shown again.'
      })
      
    } catch (error) {
      console.error('POST /api/workspace/keys error:', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}

// DELETE: Revoke an API key
export async function DELETE(req: NextRequest) {
  return withMoesif(req, async (request: NextRequest) => {
    try {
      // Use SSR client that reads session from cookies
      const supabase = await createClient()
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }

      // Get key ID from query params
      const { searchParams } = new URL(request.url)
      const keyId = searchParams.get('id')

      if (!keyId) {
        return NextResponse.json({ error: 'Key ID is required' }, { status: 400 })
      }

      // Get user's workspace
      const { data: workspaceMember, error: workspaceError } = await supabaseAdmin
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', user.id)
        .single()

      if (workspaceError || !workspaceMember) {
        return NextResponse.json({ error: 'No workspace found' }, { status: 404 })
      }

      // Revoke the key (soft delete - just update status)
      const { data: updatedKey, error: updateError } = await supabaseAdmin
        .from('api_keys')
        .update({ 
          status: 'revoked',
          updated_at: new Date().toISOString()
        })
        .eq('id', keyId)
        .eq('workspace_id', workspaceMember.workspace_id)
        .select()
        .single()

      if (updateError) {
        console.error('Error revoking key:', updateError)
        return NextResponse.json({ error: updateError.message }, { status: 500 })
      }

      if (!updatedKey) {
        return NextResponse.json({ error: 'Key not found' }, { status: 404 })
      }

      // Track in PostHog
      trackEvent('api_key_revoked', {
        key_id: keyId,
        key_name: updatedKey.name,
        workspace_id: workspaceMember.workspace_id
      })

      return NextResponse.json({ 
        success: true, 
        message: 'API key revoked successfully',
        key: {
          id: updatedKey.id,
          name: updatedKey.name,
          status: updatedKey.status
        }
      })
      
    } catch (error) {
      console.error('DELETE /api/workspace/keys error:', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}

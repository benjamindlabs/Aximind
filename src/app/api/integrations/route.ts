import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// ── GET: list all integrations for current workspace ──────────────────────
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (!membership?.workspace_id) return NextResponse.json([], { status: 200 })

    const { data, error } = await supabase
      .from('integrations')
      .select('id, type, name, is_active, created_at, config')
      .eq('workspace_id', membership.workspace_id)
      .order('created_at', { ascending: false })

    if (error) throw error

    // Mask the webhook URL — return only partial for security
    const safe = (data || []).map((row: any) => ({
      ...row,
      config: {
        ...row.config,
        webhook_url: row.config?.webhook_url
          ? `${row.config.webhook_url.slice(0, 40)}...`
          : null,
      },
    }))

    return NextResponse.json(safe)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// ── POST: add a new integration ───────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id, role')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (!membership?.workspace_id) {
      return NextResponse.json({ error: 'No workspace found' }, { status: 404 })
    }
    if (membership.role === 'viewer' || membership.role === 'member') {
      return NextResponse.json({ error: 'Only admins can manage integrations' }, { status: 403 })
    }

    const body = await request.json()
    const { type, name, config } = body

    if (!type || !config) {
      return NextResponse.json({ error: 'type and config are required' }, { status: 400 })
    }

    // Validate Slack webhook URL format
    if (type === 'slack' && config.webhook_url) {
      if (!config.webhook_url.startsWith('https://hooks.slack.com/')) {
        return NextResponse.json({ error: 'Invalid Slack webhook URL' }, { status: 400 })
      }
    }

    const { data, error } = await supabase
      .from('integrations')
      .insert({
        workspace_id: membership.workspace_id,
        type,
        name: name || type,
        config,
        is_active: true,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, id: data.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// ── DELETE: remove an integration ─────────────────────────────────────────
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id, role')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (!membership?.workspace_id) return NextResponse.json({ error: 'No workspace' }, { status: 404 })
    if (membership.role === 'viewer' || membership.role === 'member') {
      return NextResponse.json({ error: 'Only admins can manage integrations' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const { error } = await supabase
      .from('integrations')
      .delete()
      .eq('id', id)
      .eq('workspace_id', membership.workspace_id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// ── PATCH: test an integration ────────────────────────────────────────────
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (!membership?.workspace_id) return NextResponse.json({ error: 'No workspace' }, { status: 404 })

    const body = await request.json()
    const { id } = body
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    // Retrieve the full config (unmasked) for testing
    const { data: integration, error } = await supabase
      .from('integrations')
      .select('type, config')
      .eq('id', id)
      .eq('workspace_id', membership.workspace_id)
      .single()

    if (error || !integration) return NextResponse.json({ error: 'Integration not found' }, { status: 404 })

    if (integration.type === 'slack') {
      const { IncomingWebhook } = await import('@slack/webhook')
      const webhook = new IncomingWebhook(integration.config.webhook_url)
      await webhook.send({
        text: '✅ *Test message from AXIMIND CRM* — your Slack integration is working perfectly!',
      })
    }

    return NextResponse.json({ success: true, message: 'Test message sent' })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

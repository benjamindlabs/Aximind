import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Helper: get user + workspace_id (same pattern used throughout the app)
async function getContext(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: membership } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .single()

  if (!membership?.workspace_id) return null

  return { user, workspaceId: membership.workspace_id }
}

// GET — return list of completed step IDs for this user
export async function GET() {
  try {
    const supabase = await createClient()
    const ctx = await getContext(supabase)
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data, error } = await supabase
      .from('user_onboarding')
      .select('step')
      .eq('user_id', ctx.user.id)
      .eq('workspace_id', ctx.workspaceId)
      .eq('completed', true)

    if (error) throw error

    const completed_steps = (data || []).map((r: { step: string }) => r.step)
    return NextResponse.json({ completed_steps })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST — mark a single step as complete
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const ctx = await getContext(supabase)
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { step } = await request.json()
    if (!step) return NextResponse.json({ error: 'Step is required' }, { status: 400 })

    // Upsert: if the row exists update it, otherwise insert it
    const { error } = await supabase
      .from('user_onboarding')
      .upsert(
        {
          user_id: ctx.user.id,
          workspace_id: ctx.workspaceId,
          step,
          completed: true,
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,step' }
      )

    if (error) throw error

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

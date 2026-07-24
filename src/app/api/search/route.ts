import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const q = searchParams.get('q')?.trim() || ''

    if (!q) {
      return NextResponse.json({ contacts: [], leads: [], deals: [], tasks: [] })
    }

    // Get workspace ID
    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (!membership?.workspace_id) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }
    const workspaceId = membership.workspace_id

    // Perform all queries in parallel
    const [contactsRes, leadsRes, dealsRes, tasksRes] = await Promise.all([
      // Contacts: workspace-scoped, search name/email
      supabase
        .from('contacts')
        .select('id, first_name, last_name, email')
        .eq('workspace_id', workspaceId)
        .or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`)
        .limit(8),

      // Leads: no workspace_id column in DB; search name/company/email
      supabase
        .from('leads')
        .select('id, name, company, email, status')
        .or(`name.ilike.%${q}%,company.ilike.%${q}%,email.ilike.%${q}%`)
        .limit(8),

      // Deals: workspace-scoped, search title
      supabase
        .from('deals')
        .select('id, title, value, currency, status')
        .eq('workspace_id', workspaceId)
        .ilike('title', `%${q}%`)
        .limit(8),

      // Tasks: workspace-scoped, search title/description
      supabase
        .from('tasks')
        .select('id, title, status, due_date, priority')
        .eq('workspace_id', workspaceId)
        .or(`title.ilike.%${q}%,description.ilike.%${q}%`)
        .limit(8),
    ])

    return NextResponse.json({
      contacts: contactsRes.data || [],
      leads:    leadsRes.data    || [],
      deals:    dealsRes.data    || [],
      tasks:    tasksRes.data    || [],
    })
  } catch (err: any) {
    console.error('Search error:', err?.message || err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

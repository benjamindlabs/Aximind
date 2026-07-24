import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { ENTITY_FIELDS } from '@/lib/csv'
import Papa from 'papaparse'

const ALLOWED_TYPES = ['contacts', 'leads', 'deals', 'tasks'] as const
type EntityType = typeof ALLOWED_TYPES[number]

// Fields to select per entity type (flattened for CSV)
const SELECT_FIELDS: Record<EntityType, string[]> = {
  contacts: ['first_name', 'last_name', 'email', 'phone', 'company', 'title', 'status', 'notes', 'created_at'],
  leads:    ['first_name', 'last_name', 'email', 'phone', 'company', 'source', 'status', 'priority', 'notes', 'created_at'],
  deals:    ['title', 'value', 'stage', 'status', 'close_date', 'notes', 'created_at'],
  tasks:    ['title', 'description', 'status', 'priority', 'due_date', 'created_at'],
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Get workspace
    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (!membership?.workspace_id) {
      return NextResponse.json({ error: 'No workspace found' }, { status: 404 })
    }

    const { searchParams } = new URL(request.url)
    const entityType = searchParams.get('entityType') as EntityType | null
    const status     = searchParams.get('status')
    const from       = searchParams.get('from')
    const to         = searchParams.get('to')

    if (!entityType || !ALLOWED_TYPES.includes(entityType)) {
      return NextResponse.json({ error: 'Invalid entity type' }, { status: 400 })
    }

    const fields = SELECT_FIELDS[entityType]

    let query = supabase
      .from(entityType)
      .select(fields.join(', '))
      .eq('workspace_id', membership.workspace_id)
      .order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)
    if (from)   query = query.gte('created_at', from)
    if (to)     query = query.lte('created_at', to)

    const { data, error } = await query

    if (error) throw error

    // Serialize to CSV
    const csv = Papa.unparse({ fields, data: data || [] })

    const filename = `${entityType}_export_${new Date().toISOString().slice(0, 10)}.csv`

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type':        'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control':       'no-store',
      },
    })
  } catch (error: any) {
    console.error('[Export API] Error:', error?.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

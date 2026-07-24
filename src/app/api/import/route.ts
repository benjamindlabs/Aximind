import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parseCSVString, mapCSVToEntity, validateEntityRow, ENTITY_FIELDS } from '@/lib/csv'

// Allowed entity types for import
const ALLOWED_TYPES = ['contacts', 'leads', 'deals', 'tasks'] as const
type EntityType = typeof ALLOWED_TYPES[number]

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Get workspace
    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id, role')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (!membership?.workspace_id) {
      return NextResponse.json({ error: 'No workspace found' }, { status: 404 })
    }

    // Viewers cannot import data
    if (membership.role === 'viewer') {
      return NextResponse.json({ error: 'Viewers cannot import data' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const entityType = formData.get('entityType') as string | null
    const columnMapRaw = formData.get('columnMap') as string | null

    if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    if (!entityType || !ALLOWED_TYPES.includes(entityType as EntityType)) {
      return NextResponse.json({ error: 'Invalid entity type' }, { status: 400 })
    }
    if (!columnMapRaw) return NextResponse.json({ error: 'Column mapping required' }, { status: 400 })

    let columnMap: Record<string, string>
    try {
      columnMap = JSON.parse(columnMapRaw)
    } catch {
      return NextResponse.json({ error: 'Invalid column mapping JSON' }, { status: 400 })
    }

    // Read file content
    const csvText = await file.text()
    const { rows, errors: parseErrors } = parseCSVString(csvText)

    if (rows.length === 0) {
      return NextResponse.json({ error: 'CSV file is empty or could not be parsed', errors: parseErrors }, { status: 400 })
    }

    const records: Record<string, any>[] = []
    const rowErrors: string[] = [...parseErrors]

    for (let i = 0; i < rows.length; i++) {
      const mapped = mapCSVToEntity(rows[i], entityType, columnMap)
      const validationErrors = validateEntityRow(mapped, entityType)

      if (validationErrors.length > 0) {
        rowErrors.push(`Row ${i + 2}: ${validationErrors.join(', ')}`)
        continue
      }

      records.push({
        ...mapped,
        workspace_id: membership.workspace_id,
      })
    }

    if (records.length === 0) {
      return NextResponse.json({
        success: false,
        imported: 0,
        errors: rowErrors,
        message: 'No valid records to import',
      })
    }

    // Batch insert
    const { error: insertError } = await supabase
      .from(entityType)
      .insert(records)

    if (insertError) {
      return NextResponse.json({
        success: false,
        imported: 0,
        errors: [insertError.message, ...rowErrors],
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      imported: records.length,
      skipped: rows.length - records.length,
      errors: rowErrors,
    })
  } catch (error: any) {
    console.error('[Import API] Error:', error?.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

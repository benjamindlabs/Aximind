import Papa from 'papaparse'

// ── Field definitions per entity type ─────────────────────────────────────
export const ENTITY_FIELDS: Record<string, { key: string; label: string; required?: boolean }[]> = {
  contacts: [
    { key: 'first_name',   label: 'First Name',   required: true },
    { key: 'last_name',    label: 'Last Name',    required: true },
    { key: 'email',        label: 'Email',        required: true },
    { key: 'phone',        label: 'Phone' },
    { key: 'company',      label: 'Company' },
    { key: 'title',        label: 'Title' },
    { key: 'status',       label: 'Status' },
    { key: 'notes',        label: 'Notes' },
  ],
  leads: [
    { key: 'first_name',   label: 'First Name',   required: true },
    { key: 'last_name',    label: 'Last Name' },
    { key: 'email',        label: 'Email',        required: true },
    { key: 'phone',        label: 'Phone' },
    { key: 'company',      label: 'Company' },
    { key: 'source',       label: 'Source' },
    { key: 'status',       label: 'Status' },
    { key: 'priority',     label: 'Priority' },
    { key: 'notes',        label: 'Notes' },
  ],
  deals: [
    { key: 'title',        label: 'Title',        required: true },
    { key: 'value',        label: 'Value' },
    { key: 'stage',        label: 'Stage' },
    { key: 'status',       label: 'Status' },
    { key: 'close_date',   label: 'Close Date' },
    { key: 'notes',        label: 'Notes' },
  ],
  tasks: [
    { key: 'title',        label: 'Title',        required: true },
    { key: 'description',  label: 'Description' },
    { key: 'status',       label: 'Status' },
    { key: 'priority',     label: 'Priority' },
    { key: 'due_date',     label: 'Due Date' },
  ],
}

// ── Export ─────────────────────────────────────────────────────────────────

/**
 * Converts an array of objects to a CSV string and triggers a browser download.
 * Only runs client-side.
 */
export function exportToCSV(
  data: Record<string, any>[],
  filename: string,
  fields?: string[],
): void {
  if (data.length === 0) return

  const columns = fields || Object.keys(data[0])
  const rows = data.map(row => columns.map(col => row[col] ?? ''))

  const csv = Papa.unparse({ fields: columns, data: rows })
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href     = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// ── Parse ──────────────────────────────────────────────────────────────────

export interface ParseResult {
  headers: string[]
  rows: Record<string, string>[]
  errors: string[]
}

/**
 * Parse an uploaded CSV File object (client-side).
 */
export function parseCSVFile(file: File): Promise<ParseResult> {
  return new Promise(resolve => {
    const errors: string[] = []

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h: string) => h.trim(),
      complete(results) {
        if (results.errors.length > 0) {
          results.errors.forEach(e => errors.push(e.message))
        }

        resolve({
          headers: results.meta.fields || [],
          rows:    results.data as Record<string, string>[],
          errors,
        })
      },
      error(err) {
        resolve({ headers: [], rows: [], errors: [err.message] })
      },
    })
  })
}

/**
 * Parse a CSV string (server-side, e.g. from Buffer/ReadableStream).
 */
export function parseCSVString(csvString: string): ParseResult {
  const errors: string[] = []
  const results = Papa.parse<Record<string, string>>(csvString, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h: string) => h.trim(),
  })

  results.errors.forEach(e => errors.push(e.message))

  return {
    headers: results.meta.fields || [],
    rows:    results.data,
    errors,
  }
}

// ── Map CSV row to entity fields ───────────────────────────────────────────

/**
 * Map a CSV row to a CRM entity record using a column-mapping object.
 * columnMap: { csvHeader: entityField }
 */
export function mapCSVToEntity(
  row: Record<string, string>,
  entityType: string,
  columnMap: Record<string, string>,
): Record<string, any> {
  const fields = ENTITY_FIELDS[entityType] || []
  const result: Record<string, any> = {}

  for (const [csvCol, entityField] of Object.entries(columnMap)) {
    if (!entityField) continue
    const def = fields.find(f => f.key === entityField)
    if (!def) continue

    let value: any = row[csvCol]?.trim() || null

    // Type coercions
    if (entityField === 'value' && value) {
      value = parseFloat(value.replace(/[^0-9.]/g, '')) || null
    }
    if ((entityField === 'due_date' || entityField === 'close_date') && value) {
      const d = new Date(value)
      value = isNaN(d.getTime()) ? null : d.toISOString()
    }

    result[entityField] = value
  }

  return result
}

/**
 * Validate a mapped entity row — returns an array of error strings.
 */
export function validateEntityRow(
  row: Record<string, any>,
  entityType: string,
): string[] {
  const fields = ENTITY_FIELDS[entityType] || []
  const errors: string[] = []

  for (const field of fields) {
    if (field.required && !row[field.key]) {
      errors.push(`Missing required field: ${field.label}`)
    }
  }

  if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
    errors.push(`Invalid email: ${row.email}`)
  }

  return errors
}

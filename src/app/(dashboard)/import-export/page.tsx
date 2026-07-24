'use client'

import * as React from 'react'
import {
  Upload, Download, FileSpreadsheet, CheckCircle2, XCircle,
  AlertCircle, Loader2, ChevronDown, X, Eye, Plus
} from 'lucide-react'
import { parseCSVFile, ENTITY_FIELDS } from '@/lib/csv'
import { cn } from '@/lib/utils'

type Tab = 'import' | 'export'
type EntityType = 'contacts' | 'leads' | 'deals' | 'tasks'

const ENTITY_LABELS: Record<EntityType, string> = {
  contacts: 'Contacts',
  leads:    'Leads',
  deals:    'Deals',
  tasks:    'Tasks',
}

interface Toast { id: string; type: 'success' | 'error'; message: string }

function useToasts() {
  const [toasts, setToasts] = React.useState<Toast[]>([])
  const show = React.useCallback((type: 'success' | 'error', message: string) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(p => [...p, { id, type, message }])
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4500)
  }, [])
  return { toasts, show }
}

// ── Import Tab ─────────────────────────────────────────────────────────────
function ImportTab({ showToast }: { showToast: (t: 'success' | 'error', m: string) => void }) {
  const [entityType, setEntityType]     = React.useState<EntityType>('contacts')
  const [file, setFile]                 = React.useState<File | null>(null)
  const [headers, setHeaders]           = React.useState<string[]>([])
  const [rows, setRows]                 = React.useState<Record<string, string>[]>([])
  const [columnMap, setColumnMap]       = React.useState<Record<string, string>>({})
  const [isParsing, setIsParsing]       = React.useState(false)
  const [isImporting, setIsImporting]   = React.useState(false)
  const [result, setResult]             = React.useState<{ imported: number; skipped: number; errors: string[] } | null>(null)
  const [isDragging, setIsDragging]     = React.useState(false)
  const fileInputRef                    = React.useRef<HTMLInputElement>(null)

  const entityFields = ENTITY_FIELDS[entityType] || []

  const handleFile = React.useCallback(async (f: File) => {
    if (!f.name.endsWith('.csv')) { showToast('error', 'Please upload a .csv file'); return }
    setFile(f)
    setIsParsing(true)
    setResult(null)
    try {
      const parsed = await parseCSVFile(f)
      setHeaders(parsed.headers)
      setRows(parsed.rows.slice(0, 5))

      // Auto-map headers that match entity field keys or labels
      const autoMap: Record<string, string> = {}
      for (const header of parsed.headers) {
        const normalized = header.toLowerCase().replace(/[\s_-]/g, '_')
        const match = entityFields.find(f =>
          f.key === normalized || f.label.toLowerCase().replace(/\s/g, '_') === normalized
        )
        if (match) autoMap[header] = match.key
      }
      setColumnMap(autoMap)
      if (parsed.errors.length > 0) showToast('error', `Parse warnings: ${parsed.errors[0]}`)
    } catch (e: any) { showToast('error', e.message) }
    finally { setIsParsing(false) }
  }, [entityType, entityFields, showToast])

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const doImport = async () => {
    if (!file) return
    setIsImporting(true)
    setResult(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('entityType', entityType)
      form.append('columnMap', JSON.stringify(columnMap))
      const res = await fetch('/api/import', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult({ imported: data.imported, skipped: data.skipped || 0, errors: data.errors || [] })
      showToast('success', `Imported ${data.imported} ${entityType} successfully`)
    } catch (e: any) { showToast('error', e.message) }
    finally { setIsImporting(false) }
  }

  const reset = () => {
    setFile(null); setHeaders([]); setRows([]); setColumnMap({}); setResult(null)
  }

  return (
    <div className="space-y-6">
      {/* Entity selector */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>
          Import Into
        </label>
        <div className="flex gap-2 flex-wrap">
          {(Object.entries(ENTITY_LABELS) as [EntityType, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => { setEntityType(key); reset() }}
              className="px-4 py-2 text-sm font-semibold rounded-xl transition-all cursor-pointer"
              style={entityType === key
                ? { background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.2))', color: '#818cf8', border: '1px solid rgba(99,102,241,0.4)' }
                : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.08)' }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Drop zone */}
      {!file ? (
        <div
          className="relative flex flex-col items-center justify-center p-10 rounded-2xl cursor-pointer transition-all"
          style={{
            border: `2px dashed ${isDragging ? 'rgba(99,102,241,0.6)' : 'rgba(255,255,255,0.12)'}`,
            background: isDragging ? 'rgba(99,102,241,0.06)' : 'rgba(255,255,255,0.02)',
          }}
          onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          <div className="h-14 w-14 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.22)' }}>
            <Upload className="h-7 w-7" style={{ color: '#818cf8' }} />
          </div>
          <p className="text-base font-semibold text-white mb-1">Drop your CSV file here</p>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.38)' }}>or click to browse files</p>
          <p className="text-xs mt-3 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)' }}>
            Accepted: .csv files only
          </p>
        </div>
      ) : (
        <div className="rounded-2xl p-5 space-y-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
          {/* File info */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.22)' }}>
                <FileSpreadsheet className="h-5 w-5" style={{ color: '#34d399' }} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{file.name}</p>
                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.38)' }}>
                  {(file.size / 1024).toFixed(1)} KB · {rows.length > 0 ? `${rows.length}+ rows detected` : 'Parsing…'}
                </p>
              </div>
            </div>
            <button
              onClick={reset}
              className="h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer transition-all"
              style={{ color: 'rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.05)' }}
              title="Remove file"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {isParsing ? (
            <div className="flex items-center gap-3 text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
              <Loader2 className="h-4 w-4 animate-spin" /> Parsing CSV…
            </div>
          ) : (
            <>
              {/* Column mapping */}
              {headers.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: 'rgba(255,255,255,0.45)' }}>
                    Map CSV Columns → {ENTITY_LABELS[entityType]} Fields
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {headers.map(header => (
                      <div key={header} className="flex items-center gap-2">
                        <span className="text-xs font-mono truncate flex-1 px-2.5 py-1.5 rounded-lg"
                          style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.65)', maxWidth: '140px' }}>
                          {header}
                        </span>
                        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>→</span>
                        <select
                          value={columnMap[header] || ''}
                          onChange={e => setColumnMap(p => ({ ...p, [header]: e.target.value }))}
                          className="flex-1 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none"
                          style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', color: columnMap[header] ? '#818cf8' : 'rgba(255,255,255,0.35)' }}
                        >
                          <option value="">— Skip —</option>
                          {entityFields.map(f => (
                            <option key={f.key} value={f.key}>{f.label}{f.required ? ' *' : ''}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview rows */}
              {rows.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest mb-2 flex items-center gap-1.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
                    <Eye className="h-3 w-3" /> Preview (first 5 rows)
                  </p>
                  <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.03)' }}>
                          {headers.slice(0, 6).map(h => (
                            <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider"
                              style={{ color: 'rgba(255,255,255,0.35)' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            {headers.slice(0, 6).map(h => (
                              <td key={h} className="px-3 py-2 truncate max-w-[120px]"
                                style={{ color: 'rgba(255,255,255,0.65)' }}>{row[h] || '—'}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Result */}
              {result && (
                <div className="rounded-xl p-4 space-y-2"
                  style={{ background: result.imported > 0 ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${result.imported > 0 ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
                  <div className="flex items-center gap-2">
                    {result.imported > 0 ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-red-400" />}
                    <p className="text-sm font-semibold text-white">
                      {result.imported} records imported, {result.skipped} skipped
                    </p>
                  </div>
                  {result.errors.slice(0, 3).map((e, i) => (
                    <p key={i} className="text-xs text-red-400">{e}</p>
                  ))}
                  {result.errors.length > 3 && (
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>+{result.errors.length - 3} more errors</p>
                  )}
                </div>
              )}

              {/* Import button */}
              <div className="flex justify-end">
                <button
                  onClick={doImport}
                  disabled={isImporting || headers.length === 0}
                  className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer disabled:opacity-40 transition-all"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 4px 14px rgba(99,102,241,0.3)' }}
                >
                  {isImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {isImporting ? 'Importing…' : `Import ${ENTITY_LABELS[entityType]}`}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Export Tab ─────────────────────────────────────────────────────────────
function ExportTab({ showToast }: { showToast: (t: 'success' | 'error', m: string) => void }) {
  const [entityType, setEntityType] = React.useState<EntityType>('contacts')
  const [status, setStatus]         = React.useState('')
  const [fromDate, setFromDate]     = React.useState('')
  const [toDate, setToDate]         = React.useState('')
  const [isExporting, setIsExporting] = React.useState(false)

  const doExport = async () => {
    setIsExporting(true)
    try {
      const params = new URLSearchParams({ entityType })
      if (status)   params.set('status', status)
      if (fromDate) params.set('from', fromDate)
      if (toDate)   params.set('to', toDate)

      const res = await fetch(`/api/export?${params.toString()}`)
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Export failed')
      }

      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const filename = `${entityType}_export_${new Date().toISOString().slice(0, 10)}.csv`
      link.href = url; link.download = filename
      document.body.appendChild(link); link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      showToast('success', `${ENTITY_LABELS[entityType]} exported successfully`)
    } catch (e: any) { showToast('error', e.message) }
    finally { setIsExporting(false) }
  }

  const inputCls = "w-full rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-all"
  const inputSty: React.CSSProperties = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }

  return (
    <div className="space-y-6">
      {/* Entity type */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>
          Export From
        </label>
        <div className="flex gap-2 flex-wrap">
          {(Object.entries(ENTITY_LABELS) as [EntityType, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setEntityType(key)}
              className="px-4 py-2 text-sm font-semibold rounded-xl transition-all cursor-pointer"
              style={entityType === key
                ? { background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.2))', color: '#818cf8', border: '1px solid rgba(99,102,241,0.4)' }
                : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.08)' }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl p-5 space-y-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.45)' }}>
          Filters (optional)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.42)' }}>Status</label>
            <input
              type="text"
              value={status}
              onChange={e => setStatus(e.target.value)}
              placeholder="e.g. active, won"
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.42)' }}>From Date</label>
            <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className={inputCls} style={inputSty} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.42)' }}>To Date</label>
            <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className={inputCls} style={inputSty} />
          </div>
        </div>
      </div>

      {/* Available fields preview */}
      <div className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: 'rgba(255,255,255,0.45)' }}>
          Fields Included in Export
        </p>
        <div className="flex flex-wrap gap-2">
          {(ENTITY_FIELDS[entityType] || []).map(f => (
            <span key={f.key}
              className="text-xs px-2.5 py-1 rounded-lg font-medium"
              style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.18)' }}>
              {f.label}
            </span>
          ))}
          <span className="text-xs px-2.5 py-1 rounded-lg font-medium"
            style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.38)', border: '1px solid rgba(255,255,255,0.08)' }}>
            Created At
          </span>
        </div>
      </div>

      {/* Export button */}
      <div className="flex justify-end">
        <button
          onClick={doExport}
          disabled={isExporting}
          className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer disabled:opacity-40 transition-all"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 4px 14px rgba(99,102,241,0.3)' }}
        >
          {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {isExporting ? 'Exporting…' : `Download ${ENTITY_LABELS[entityType]} CSV`}
        </button>
      </div>
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function ImportExportPage() {
  const [tab, setTab] = React.useState<Tab>('import')
  const { toasts, show } = useToasts()

  return (
    <div className="max-w-[900px] mx-auto pb-12 ax-fade-up">

      {/* Toasts */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl min-w-[300px]"
            style={{
              background: 'rgba(10,14,58,0.98)',
              border: `1px solid ${t.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              backdropFilter: 'blur(16px)',
            }}>
            {t.type === 'success'
              ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              : <XCircle className="h-4 w-4 shrink-0 text-red-400" />}
            <p className="text-sm font-medium text-white flex-1">{t.message}</p>
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-7">
        <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.22)' }}>
          <FileSpreadsheet className="h-5 w-5" style={{ color: '#818cf8' }} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Import / Export</h1>
          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
            Bulk import records from CSV or export your data for analysis.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {[
          { id: 'import' as Tab, label: 'Import', icon: Upload },
          { id: 'export' as Tab, label: 'Export', icon: Download },
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer"
            style={tab === id
              ? { background: 'linear-gradient(135deg, rgba(99,102,241,0.28), rgba(139,92,246,0.18))', color: '#818cf8', border: '1px solid rgba(99,102,241,0.22)' }
              : { color: 'rgba(255,255,255,0.45)', border: '1px solid transparent' }
            }>
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {tab === 'import' ? <ImportTab showToast={show} /> : <ExportTab showToast={show} />}
      </div>
    </div>
  )
}

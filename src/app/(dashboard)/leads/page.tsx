'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Plus, Search, Target, Pencil, Trash2, ChevronDown,
  TrendingUp, Layers, Award, Sparkles, DollarSign,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useCan } from '@/hooks/usePermissions'
import type { Lead, LeadStatus, LeadPriority } from './types'
import {
  formatDate, formatCurrency, getStatusClasses, getStatusDotColor,
  getPriorityClasses, capitalize, getSourceLabel,
} from './utils'
import { ToastProvider, useToast } from './toast'
import { LeadFormModal } from './lead-form-modal'
import { DeleteConfirmation } from './delete-confirmation'

const STATUS_FILTERS = [
  { value: 'all',          label: 'All Statuses' },
  { value: 'new',          label: 'New' },
  { value: 'contacted',    label: 'Contacted' },
  { value: 'qualified',    label: 'Qualified' },
  { value: 'unqualified',  label: 'Unqualified' },
  { value: 'converted',    label: 'Converted' },
  { value: 'lost',         label: 'Lost' },
]
const PRIORITY_FILTERS = [
  { value: 'all',    label: 'All Priorities' },
  { value: 'low',    label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high',   label: 'High' },
]

// ── Status / Priority badge styles ────────────────────────────────────────
function getLeadStatusStyle(status: string): React.CSSProperties {
  switch (status) {
    case 'new':         return { background: 'rgba(59,130,246,0.12)',  color: '#60a5fa', border: '1px solid rgba(59,130,246,0.22)' }
    case 'contacted':   return { background: 'rgba(168,85,247,0.12)',  color: '#c084fc', border: '1px solid rgba(168,85,247,0.22)' }
    case 'qualified':   return { background: 'rgba(16,185,129,0.12)',  color: '#34d399', border: '1px solid rgba(16,185,129,0.22)' }
    case 'unqualified': return { background: 'rgba(245,158,11,0.12)',  color: '#fbbf24', border: '1px solid rgba(245,158,11,0.22)' }
    case 'converted':   return { background: 'rgba(99,102,241,0.12)',  color: '#818cf8', border: '1px solid rgba(99,102,241,0.22)' }
    case 'lost':        return { background: 'rgba(239,68,68,0.10)',   color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }
    default:            return { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.1)' }
  }
}
function getLeadPriorityStyle(priority: string): React.CSSProperties {
  switch (priority) {
    case 'high':   return { background: 'rgba(249,115,22,0.14)', color: '#fb923c', border: '1px solid rgba(249,115,22,0.25)' }
    case 'medium': return { background: 'rgba(245,158,11,0.12)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.22)' }
    default:       return { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.1)' }
  }
}

// ── Mini stat widget ──────────────────────────────────────────────────────
function MiniStat({ label, value, icon: Icon, accentColor, accentBg }: {
  label: string; value: number; icon: React.ComponentType<any>
  accentColor: string; accentBg: string
}) {
  return (
    <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
      <div className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: accentBg }}>
        <Icon className="h-4 w-4" style={{ color: accentColor }} />
      </div>
      <div>
        <div className="text-lg font-bold text-white leading-none">{value}</div>
        <div className="text-xs mt-0.5 leading-none" style={{ color: 'rgba(255,255,255,0.42)' }}>{label}</div>
      </div>
    </div>
  )
}

// ── Dropdown ──────────────────────────────────────────────────────────────
function FilterDropdown({
  options, value, onChange, dropRef,
}: {
  options: { value: string; label: string }[]
  value: string
  onChange: (v: string) => void
  dropRef: React.RefObject<HTMLDivElement>
}) {
  const [open, setOpen] = React.useState(false)
  const label = options.find(o => o.value === value)?.label || options[0].label

  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [dropRef])

  return (
    <div className="relative" ref={dropRef}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 h-9 px-3.5 rounded-lg text-sm font-medium transition-colors cursor-pointer"
        style={value !== 'all'
          ? { background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.28)', color: '#818cf8' }
          : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.55)' }
        }
      >
        {label}
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div
          className="absolute top-full left-0 mt-1.5 w-44 rounded-xl py-1.5 z-20 shadow-2xl"
          style={{ background: 'rgba(10,14,58,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(16px)' }}
        >
          {options.map(o => (
            <button
              key={o.value}
              onClick={() => { onChange(o.value); setOpen(false) }}
              className="w-full text-left px-3.5 py-2 text-sm transition-colors cursor-pointer"
              style={{ color: value === o.value ? '#818cf8' : 'rgba(255,255,255,0.55)', background: value === o.value ? 'rgba(99,102,241,0.1)' : 'transparent' }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────
function LeadsContent() {
  const { showToast } = useToast()

  const [leads, setLeads]             = React.useState<Lead[]>([])
  const [loading, setLoading]         = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter]     = React.useState('all')
  const [priorityFilter, setPriorityFilter] = React.useState('all')
  const [showAddModal, setShowAddModal]     = React.useState(false)
  const [editLead, setEditLead]       = React.useState<Lead | null>(null)
  const [deleteLead, setDeleteLead]   = React.useState<Lead | null>(null)
  const [deleteLoading, setDeleteLoading] = React.useState(false)
  const canDelete = useCan('delete_data')

  const statusRef   = React.useRef<HTMLDivElement>(null!)
  const priorityRef = React.useRef<HTMLDivElement>(null!)

  const fetchLeads = React.useCallback(async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setLeads((data as unknown as Lead[]) || [])
    } catch (err: any) {
      console.error('Error fetching leads:', err?.message || 'Unknown error')
      showToast('error', 'Failed to load leads.')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  React.useEffect(() => { fetchLeads() }, [fetchLeads])

  const filteredLeads = React.useMemo(() => {
    let result = leads
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(l => l.title.toLowerCase().includes(q))
    }
    if (statusFilter !== 'all')   result = result.filter(l => l.status === statusFilter)
    if (priorityFilter !== 'all') result = result.filter(l => l.priority === priorityFilter)
    return result
  }, [leads, searchQuery, statusFilter, priorityFilter])

  const stats = React.useMemo(() => ({
    total:     leads.length,
    new:       leads.filter(l => l.status === 'new').length,
    qualified: leads.filter(l => l.status === 'qualified').length,
    converted: leads.filter(l => l.status === 'converted').length,
  }), [leads])

  const handleDelete = async () => {
    if (!deleteLead) return
    setDeleteLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('leads').delete().eq('id', deleteLead.id)
      if (error) throw error
      setDeleteLead(null); showToast('success', 'Lead deleted successfully.'); fetchLeads()
    } catch (err: any) {
      console.error('Error deleting lead:', err?.message || 'Unknown error')
      showToast('error', err?.message || 'Failed to delete lead.')
    } finally { setDeleteLoading(false) }
  }

  const handleAddSuccess  = () => { setShowAddModal(false); showToast('success', 'Lead created successfully.'); fetchLeads() }
  const handleEditSuccess = () => { setEditLead(null);      showToast('success', 'Lead updated successfully.'); fetchLeads() }

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.22)' }}
          >
            <Target className="h-5 w-5" style={{ color: '#34d399' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
              Leads
              {!loading && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(99,102,241,0.14)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }}>
                  {leads.length}
                </span>
              )}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>Track and qualify your inbound pipeline.</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="ax-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Lead
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniStat label="Total Leads" value={stats.total}     icon={Layers}     accentColor="rgba(255,255,255,0.55)" accentBg="rgba(255,255,255,0.06)" />
        <MiniStat label="New"         value={stats.new}       icon={Sparkles}   accentColor="#60a5fa"                accentBg="rgba(59,130,246,0.14)" />
        <MiniStat label="Qualified"   value={stats.qualified} icon={Award}      accentColor="#34d399"                accentBg="rgba(16,185,129,0.14)" />
        <MiniStat label="Converted"   value={stats.converted} icon={TrendingUp} accentColor="#818cf8"                accentBg="rgba(99,102,241,0.14)" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'rgba(255,255,255,0.25)' }} />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search leads by title..."
            className="ax-input h-9 pl-9 pr-4 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <FilterDropdown options={STATUS_FILTERS}   value={statusFilter}   onChange={setStatusFilter}   dropRef={statusRef} />
          <FilterDropdown options={PRIORITY_FILTERS} value={priorityFilter} onChange={setPriorityFilter} dropRef={priorityRef} />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {loading ? (
          <div className="p-5 space-y-2.5">
            {[...Array(6)].map((_, i) => <div key={i} className="h-12 ax-skeleton rounded-xl" />)}
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-3">
            <div className="h-12 w-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <Target className="h-6 w-6" style={{ color: 'rgba(255,255,255,0.2)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                {searchQuery || statusFilter !== 'all' || priorityFilter !== 'all' ? 'No leads found' : 'No leads yet'}
              </p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
                {searchQuery || statusFilter !== 'all' || priorityFilter !== 'all'
                  ? 'Try adjusting your search or filter values.'
                  : 'Add your first lead to track a new opportunity.'}
              </p>
            </div>
            {!searchQuery && statusFilter === 'all' && priorityFilter === 'all' && (
              <button onClick={() => setShowAddModal(true)} className="ax-btn-primary px-4 py-2 text-sm cursor-pointer">
                <Plus className="h-4 w-4 inline mr-1.5" />Add Lead
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {['Title', 'Status', 'Priority', 'Est. Value', 'Source', 'Created', ''].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.35)' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map(lead => (
                    <tr
                      key={lead.id}
                      className="group transition-all"
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.025)' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/leads/${lead.id}`}
                          className="text-sm font-medium text-white hover:text-indigo-300 transition-colors truncate block max-w-xs"
                        >
                          {lead.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className="ax-badge text-[11px] font-semibold capitalize" style={getLeadStatusStyle(lead.status)}>
                          <span className="h-1.5 w-1.5 rounded-full inline-block" style={{ background: 'currentColor' }} />
                          {capitalize(lead.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="ax-badge text-[11px] font-semibold capitalize" style={getLeadPriorityStyle(lead.priority)}>
                          {capitalize(lead.priority)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-semibold" style={{ color: lead.estimated_value ? '#34d399' : 'rgba(255,255,255,0.22)' }}>
                          {lead.estimated_value !== null ? formatCurrency(lead.estimated_value) : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.42)' }}>{getSourceLabel(lead.source)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.38)' }}>{formatDate(lead.created_at)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity justify-end">
                          <button
                            onClick={() => setEditLead(lead)}
                            className="h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer transition-all"
                            style={{ color: 'rgba(255,255,255,0.35)' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#818cf8'; (e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.12)' }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              onClick={() => setDeleteLead(lead)}
                              className="h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer transition-all"
                              style={{ color: 'rgba(255,255,255,0.35)' }}
                              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)' }}
                              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="lg:hidden divide-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
              {filteredLeads.map(lead => (
                <div key={lead.id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/leads/${lead.id}`} className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">{lead.title}</h3>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="ax-badge text-[11px] capitalize" style={getLeadStatusStyle(lead.status)}>{capitalize(lead.status)}</span>
                        <span className="ax-badge text-[11px] capitalize" style={getLeadPriorityStyle(lead.priority)}>{capitalize(lead.priority)}</span>
                      </div>
                    </Link>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => setEditLead(lead)} className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      {canDelete && (
                        <button onClick={() => setDeleteLead(lead)} className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="block" style={{ color: 'rgba(255,255,255,0.4)' }}>Value</span>
                      <span className="font-semibold" style={{ color: lead.estimated_value ? '#34d399' : 'rgba(255,255,255,0.3)' }}>
                        {lead.estimated_value ? formatCurrency(lead.estimated_value) : '—'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block" style={{ color: 'rgba(255,255,255,0.4)' }}>Created</span>
                      <span style={{ color: 'rgba(255,255,255,0.55)' }}>{formatDate(lead.created_at)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {showAddModal && <LeadFormModal mode="add" onSuccess={handleAddSuccess} onClose={() => setShowAddModal(false)} />}
      {editLead     && <LeadFormModal mode="edit" lead={editLead} onSuccess={handleEditSuccess} onClose={() => setEditLead(null)} />}
      {deleteLead   && <DeleteConfirmation lead={deleteLead} loading={deleteLoading} onConfirm={handleDelete} onCancel={() => setDeleteLead(null)} />}
    </div>
  )
}

export default function LeadsPage() {
  return (
    <ToastProvider>
      <LeadsContent />
    </ToastProvider>
  )
}

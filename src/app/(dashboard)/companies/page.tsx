'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Plus, Search, Building2, Pencil, Trash2, ChevronDown,
  Mail, Phone, Globe, MapPin, Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { useCan } from '@/hooks/usePermissions'
import type { Company } from './types'
import {
  getCompanyInitial, getAvatarColor, formatDate, getSizeClasses,
  getLocation, ensureProtocol, formatWebsite,
} from './utils'
import { ToastProvider, useToast } from './toast'
import { CompanyFormModal } from './company-form-modal'
import { DeleteConfirmation } from './delete-confirmation'

const SIZE_FILTERS: { value: string; label: string }[] = [
  { value: 'all',     label: 'All Sizes' },
  { value: '1-10',    label: '1-10' },
  { value: '11-50',   label: '11-50' },
  { value: '51-200',  label: '51-200' },
  { value: '201-500', label: '201-500' },
  { value: '500+',    label: '500+' },
]

// ── Company card ────────────────────────────────────────────────────────────
function CompanyCard({
  company,
  onEdit,
  onDelete,
}: {
  company: Company
  onEdit: () => void
  onDelete: () => void
}) {
  const initial     = getCompanyInitial(company.name)
  const avatarColor = getAvatarColor(company.name)
  const location    = getLocation(company.city, company.country)
  const canDelete   = useCan('delete_data')

  return (
    <div className="relative group rounded-2xl flex flex-col gap-3.5 p-4 ax-card ax-card-lift overflow-hidden">
      {/* Subtle background glow */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-2xl"
        style={{ background: `radial-gradient(ellipse at 0% 0%, ${avatarColor}22 0%, transparent 60%)` }}
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <Link href={`/companies/${company.id}`} className="flex items-center gap-3 min-w-0">
          <div
            className="h-11 w-11 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-md"
            style={{ backgroundColor: avatarColor }}
          >
            {initial}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate group-hover:text-indigo-300 transition-colors">
              {company.name}
            </p>
            {company.industry && (
              <p className="text-xs truncate mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
                {company.industry}
              </p>
            )}
          </div>
        </Link>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={onEdit}
            className="h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer"
            style={{ color: 'rgba(255,255,255,0.35)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#818cf8'; (e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.12)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            title="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {canDelete && (
            <button
              onClick={onDelete}
              className="h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer"
              style={{ color: 'rgba(255,255,255,0.35)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
              title="Delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="space-y-1.5">
        {company.email && (
          <div className="flex items-center gap-2">
            <Mail className="h-3 w-3 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }} />
            <span className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.55)' }}>{company.email}</span>
          </div>
        )}
        {company.phone && (
          <div className="flex items-center gap-2">
            <Phone className="h-3 w-3 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }} />
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>{company.phone}</span>
          </div>
        )}
        {company.website && (
          <div className="flex items-center gap-2">
            <Globe className="h-3 w-3 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }} />
            <a
              href={ensureProtocol(company.website)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              className="text-xs truncate transition-colors"
              style={{ color: '#818cf8' }}
            >
              {formatWebsite(company.website)}
            </a>
          </div>
        )}
        {location && (
          <div className="flex items-center gap-2">
            <MapPin className="h-3 w-3 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }} />
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>{location}</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-2">
          {company.size && (
            <span
              className="ax-badge text-[11px]"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.09)' }}
            >
              <Users className="h-2.5 w-2.5" />
              {company.size}
            </span>
          )}
        </div>
        <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.28)' }}>
          {formatDate(company.created_at)}
        </span>
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl p-4 space-y-3.5 ax-card">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl ax-skeleton shrink-0" />
        <div className="flex-1 space-y-1.5">
          <div className="h-3.5 w-28 ax-skeleton" />
          <div className="h-2.5 w-20 ax-skeleton" />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="h-3 w-full ax-skeleton" />
        <div className="h-3 w-3/4 ax-skeleton" />
        <div className="h-3 w-1/2 ax-skeleton" />
      </div>
      <div className="h-px bg-white/05" />
      <div className="flex items-center justify-between">
        <div className="h-5 w-12 ax-skeleton rounded-full" />
        <div className="h-3 w-14 ax-skeleton" />
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────
function CompaniesContent() {
  const { showToast } = useToast()

  const [companies, setCompanies]     = React.useState<Company[]>([])
  const [loading, setLoading]         = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [sizeFilter, setSizeFilter]   = React.useState('all')
  const [showAddModal, setShowAddModal]   = React.useState(false)
  const [editCompany, setEditCompany]     = React.useState<Company | null>(null)
  const [deleteCompany, setDeleteCompany] = React.useState<Company | null>(null)
  const [deleteLoading, setDeleteLoading] = React.useState(false)
  const [showSizeDropdown, setShowSizeDropdown] = React.useState(false)

  const sizeDropdownRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (sizeDropdownRef.current && !sizeDropdownRef.current.contains(e.target as Node)) {
        setShowSizeDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const fetchCompanies = React.useCallback(async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from('companies').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setCompanies((data as unknown as Company[]) || [])
    } catch (err: any) {
      console.error('Error fetching companies:', err?.message || 'Unknown error')
      showToast('error', 'Failed to load companies.')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  React.useEffect(() => { fetchCompanies() }, [fetchCompanies])

  const filteredCompanies = React.useMemo(() => {
    let result = companies
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(c => {
        const name  = c.name.toLowerCase()
        const indus = (c.industry || '').toLowerCase()
        return name.includes(q) || indus.includes(q)
      })
    }
    if (sizeFilter !== 'all') result = result.filter(c => c.size === sizeFilter)
    return result
  }, [companies, searchQuery, sizeFilter])

  const handleDelete = async () => {
    if (!deleteCompany) return
    setDeleteLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('companies').delete().eq('id', deleteCompany.id)
      if (error) throw error
      setDeleteCompany(null)
      showToast('success', 'Company deleted successfully.')
      fetchCompanies()
    } catch (err: any) {
      console.error('Error deleting company:', err?.message || 'Unknown error')
      showToast('error', err?.message || 'Failed to delete company.')
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleAddSuccess  = () => { setShowAddModal(false);  showToast('success', 'Company created successfully.'); fetchCompanies() }
  const handleEditSuccess = () => { setEditCompany(null);    showToast('success', 'Company updated successfully.'); fetchCompanies() }

  const selectedSizeLabel = SIZE_FILTERS.find(f => f.value === sizeFilter)?.label || 'All Sizes'

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(168,85,247,0.14)', border: '1px solid rgba(168,85,247,0.22)' }}
          >
            <Building2 className="h-5 w-5" style={{ color: '#c084fc' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Companies</h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
              {!loading && `${companies.length} total companies`}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="ax-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Company
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'rgba(255,255,255,0.25)' }} />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by name or industry..."
            className="ax-input h-9 pl-9 pr-4 text-sm"
          />
        </div>

        <div className="relative" ref={sizeDropdownRef}>
          <button
            onClick={() => setShowSizeDropdown(!showSizeDropdown)}
            className="flex items-center gap-2 h-9 px-3.5 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            style={sizeFilter !== 'all'
              ? { background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.28)', color: '#818cf8' }
              : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.55)' }
            }
          >
            {selectedSizeLabel}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          {showSizeDropdown && (
            <div
              className="absolute top-full left-0 mt-1.5 w-40 rounded-xl py-1.5 z-20 shadow-2xl"
              style={{ background: 'rgba(10,14,58,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(16px)' }}
            >
              {SIZE_FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => { setSizeFilter(f.value); setShowSizeDropdown(false) }}
                  className="w-full text-left px-3.5 py-2 text-sm transition-colors cursor-pointer"
                  style={{ color: sizeFilter === f.value ? '#818cf8' : 'rgba(255,255,255,0.55)', background: sizeFilter === f.value ? 'rgba(99,102,241,0.1)' : 'transparent' }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filteredCompanies.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
          <div className="h-16 w-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <Building2 className="h-7 w-7" style={{ color: 'rgba(255,255,255,0.2)' }} />
          </div>
          <div>
            <p className="text-base font-semibold text-white">
              {searchQuery || sizeFilter !== 'all' ? 'No companies found' : 'No companies yet'}
            </p>
            <p className="text-sm mt-1.5" style={{ color: 'rgba(255,255,255,0.38)' }}>
              {searchQuery || sizeFilter !== 'all' ? 'Try adjusting your search or filter.' : 'Add your first company to get started.'}
            </p>
          </div>
          {!searchQuery && sizeFilter === 'all' && (
            <button onClick={() => setShowAddModal(true)} className="ax-btn-primary px-4 py-2 text-sm cursor-pointer">
              <Plus className="h-4 w-4 inline mr-1.5" />
              Add Company
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredCompanies.map(company => (
            <CompanyCard
              key={company.id}
              company={company}
              onEdit={() => setEditCompany(company)}
              onDelete={() => setDeleteCompany(company)}
            />
          ))}
        </div>
      )}

      {showAddModal && (
        <CompanyFormModal mode="add" onSuccess={handleAddSuccess} onClose={() => setShowAddModal(false)} />
      )}
      {editCompany && (
        <CompanyFormModal mode="edit" company={editCompany} onSuccess={handleEditSuccess} onClose={() => setEditCompany(null)} />
      )}
      {deleteCompany && (
        <DeleteConfirmation
          company={deleteCompany}
          loading={deleteLoading}
          onConfirm={handleDelete}
          onCancel={() => setDeleteCompany(null)}
        />
      )}
    </div>
  )
}

export default function CompaniesPage() {
  return (
    <ToastProvider>
      <CompaniesContent />
    </ToastProvider>
  )
}

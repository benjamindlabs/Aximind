'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Plus, Search, Users, Pencil, Trash2, ChevronDown,
  Mail, Phone, UserCheck,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { useCan } from '@/hooks/usePermissions'
import type { Contact, ContactStatus } from './types'
import {
  getInitials, getAvatarColor, formatDate, getStatusClasses,
  getStatusDotColor, capitalize, getSourceLabel, getFullName,
} from './utils'
import { ToastProvider, useToast } from './toast'
import { ContactFormModal } from './contact-form-modal'
import { DeleteConfirmation } from './delete-confirmation'

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: 'all',      label: 'All Statuses' },
  { value: 'active',   label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'blocked',  label: 'Blocked' },
]

// ── Status badge style ──────────────────────────────────────────────────────
function getStatusStyle(status: string): React.CSSProperties {
  switch (status) {
    case 'active':   return { background: 'rgba(16,185,129,0.12)',  color: '#34d399', border: '1px solid rgba(16,185,129,0.22)' }
    case 'inactive': return { background: 'rgba(245,158,11,0.12)',  color: '#fbbf24', border: '1px solid rgba(245,158,11,0.22)' }
    case 'blocked':  return { background: 'rgba(239,68,68,0.12)',   color: '#f87171', border: '1px solid rgba(239,68,68,0.22)' }
    default:         return { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.1)' }
  }
}

// ── Contact list row ──────────────────────────────────────────────────────────
function ContactCard({
  contact,
  onEdit,
  onDelete,
}: {
  contact: Contact
  onEdit: () => void
  onDelete: () => void
}) {
  const fullName    = getFullName(contact.first_name, contact.last_name)
  const canDelete   = useCan('delete_data')
  const initials    = getInitials(contact.first_name, contact.last_name)
  const avatarColor = getAvatarColor(fullName)

  return (
    <div
      className="group flex items-center gap-4 px-4 py-3 transition-all"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.025)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
    >
      {/* Avatar */}
      <Link href={`/contacts/${contact.id}`} className="shrink-0">
        <div
          className="h-9 w-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shadow-md"
          style={{ backgroundColor: avatarColor }}
        >
          {initials}
        </div>
      </Link>

      {/* Name + title */}
      <Link href={`/contacts/${contact.id}`} className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate group-hover:text-indigo-300 transition-colors">
          {fullName}
        </p>
        {contact.job_title && (
          <p className="text-xs truncate mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
            {contact.job_title}
          </p>
        )}
      </Link>

      {/* Email */}
      <div className="hidden sm:flex items-center gap-1.5 min-w-0 w-48 shrink-0">
        {contact.email ? (
          <>
            <Mail className="h-3 w-3 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }} />
            <span className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.5)' }}>{contact.email}</span>
          </>
        ) : (
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>—</span>
        )}
      </div>

      {/* Phone */}
      <div className="hidden md:flex items-center gap-1.5 w-36 shrink-0">
        {contact.phone ? (
          <>
            <Phone className="h-3 w-3 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }} />
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>{contact.phone}</span>
          </>
        ) : (
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>—</span>
        )}
      </div>

      {/* Status badge */}
      <div className="hidden sm:block shrink-0">
        <span className="ax-badge text-[11px] font-semibold capitalize" style={getStatusStyle(contact.status)}>
          <span className="h-1.5 w-1.5 rounded-full inline-block" style={{ background: 'currentColor' }} />
          {capitalize(contact.status)}
        </span>
      </div>

      {/* Created */}
      <span className="hidden lg:block text-[11px] shrink-0 w-20 text-right" style={{ color: 'rgba(255,255,255,0.28)' }}>
        {formatDate(contact.created_at)}
      </span>

      {/* Actions */}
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
  )
}

// ── Skeleton row ───────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="flex items-center gap-4 px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <div className="h-9 w-9 rounded-xl ax-skeleton shrink-0" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 w-36 ax-skeleton" />
        <div className="h-2.5 w-24 ax-skeleton" />
      </div>
      <div className="hidden sm:block h-3 w-44 ax-skeleton" />
      <div className="hidden md:block h-3 w-28 ax-skeleton" />
      <div className="hidden sm:block h-5 w-16 ax-skeleton rounded-full" />
    </div>
  )
}

// ── Main content ──────────────────────────────────────────────────────────
function ContactsContent() {
  const { showToast } = useToast()

  const [contacts, setContacts]       = React.useState<Contact[]>([])
  const [loading, setLoading]         = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [showAddModal, setShowAddModal]  = React.useState(false)
  const [editContact, setEditContact]    = React.useState<Contact | null>(null)
  const [deleteContact, setDeleteContact] = React.useState<Contact | null>(null)
  const [deleteLoading, setDeleteLoading] = React.useState(false)
  const [showStatusDropdown, setShowStatusDropdown] = React.useState(false)

  const statusDropdownRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setShowStatusDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const fetchContacts = React.useCallback(async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('contacts').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setContacts((data as unknown as Contact[]) || [])
    } catch (err: any) {
      console.error('Error fetching contacts:', err?.message || 'Unknown error')
      showToast('error', 'Failed to load contacts.')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  React.useEffect(() => { fetchContacts() }, [fetchContacts])

  const filteredContacts = React.useMemo(() => {
    let result = contacts
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(c => {
        const fullName = getFullName(c.first_name, c.last_name).toLowerCase()
        const email    = (c.email || '').toLowerCase()
        return fullName.includes(q) || email.includes(q)
      })
    }
    if (statusFilter !== 'all') result = result.filter(c => c.status === statusFilter)
    return result
  }, [contacts, searchQuery, statusFilter])

  const handleDelete = async () => {
    if (!deleteContact) return
    setDeleteLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('contacts').delete().eq('id', deleteContact.id)
      if (error) throw error
      setDeleteContact(null)
      showToast('success', 'Contact deleted successfully.')
      fetchContacts()
    } catch (err: any) {
      console.error('Error deleting contact:', err?.message || 'Unknown error')
      showToast('error', err?.message || 'Failed to delete contact.')
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleAddSuccess  = () => { setShowAddModal(false);  showToast('success', 'Contact created successfully.'); fetchContacts() }
  const handleEditSuccess = () => { setEditContact(null);    showToast('success', 'Contact updated successfully.'); fetchContacts() }

  const selectedStatusLabel = STATUS_FILTERS.find(f => f.value === statusFilter)?.label || 'All Statuses'

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(59,130,246,0.14)', border: '1px solid rgba(59,130,246,0.22)' }}
          >
            <Users className="h-5 w-5" style={{ color: '#60a5fa' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Contacts</h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
              {!loading && `${contacts.length} total contacts`}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="ax-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Contact
        </button>
      </div>

      {/* ── Search + Filter ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'rgba(255,255,255,0.25)' }} />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="ax-input h-9 pl-9 pr-4 text-sm"
          />
        </div>

        {/* Status filter */}
        <div className="relative" ref={statusDropdownRef}>
          <button
            onClick={() => setShowStatusDropdown(!showStatusDropdown)}
            className="flex items-center gap-2 h-9 px-3.5 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            style={statusFilter !== 'all'
              ? { background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.28)', color: '#818cf8' }
              : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.55)' }
            }
          >
            {selectedStatusLabel}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {showStatusDropdown && (
            <div
              className="absolute top-full left-0 mt-1.5 w-44 rounded-xl py-1.5 z-20 shadow-2xl"
              style={{ background: 'rgba(10,14,58,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(16px)' }}
            >
              {STATUS_FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => { setStatusFilter(f.value); setShowStatusDropdown(false) }}
                  className="w-full text-left px-3.5 py-2 text-sm transition-colors cursor-pointer"
                  style={{ color: statusFilter === f.value ? '#818cf8' : 'rgba(255,255,255,0.55)', background: statusFilter === f.value ? 'rgba(99,102,241,0.1)' : 'transparent' }}
                  onMouseEnter={e => { if (statusFilter !== f.value) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)' }}
                  onMouseLeave={e => { if (statusFilter !== f.value) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Contacts list ──────────────────────────────────────────────── */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {/* Table header */}
        {!loading && filteredContacts.length > 0 && (
          <div className="hidden sm:flex items-center gap-4 px-4 py-2.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="w-9 shrink-0" />
            <div className="flex-1 text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.32)' }}>Name</div>
            <div className="hidden sm:block w-48 shrink-0 text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.32)' }}>Email</div>
            <div className="hidden md:block w-36 shrink-0 text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.32)' }}>Phone</div>
            <div className="hidden sm:block shrink-0 w-20 text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.32)' }}>Status</div>
            <div className="hidden lg:block w-20 text-right shrink-0 text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.32)' }}>Added</div>
            <div className="w-16 shrink-0" />
          </div>
        )}

        {loading ? (
          <div>
            {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <div
              className="h-16 w-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
            >
              <Users className="h-7 w-7" style={{ color: 'rgba(255,255,255,0.2)' }} />
            </div>
            <div>
              <p className="text-base font-semibold text-white">
                {searchQuery || statusFilter !== 'all' ? 'No contacts found' : 'No contacts yet'}
              </p>
              <p className="text-sm mt-1.5" style={{ color: 'rgba(255,255,255,0.38)' }}>
                {searchQuery || statusFilter !== 'all'
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Add your first contact to start building your CRM.'}
              </p>
            </div>
            {!searchQuery && statusFilter === 'all' && (
              <button onClick={() => setShowAddModal(true)} className="ax-btn-primary px-4 py-2 text-sm cursor-pointer">
                <Plus className="h-4 w-4 inline mr-1.5" />
                Add Contact
              </button>
            )}
          </div>
        ) : (
          <div>
            {filteredContacts.map(contact => (
              <ContactCard
                key={contact.id}
                contact={contact}
                onEdit={() => setEditContact(contact)}
                onDelete={() => setDeleteContact(contact)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────── */}
      {showAddModal && (
        <ContactFormModal mode="add" onSuccess={handleAddSuccess} onClose={() => setShowAddModal(false)} />
      )}
      {editContact && (
        <ContactFormModal mode="edit" contact={editContact} onSuccess={handleEditSuccess} onClose={() => setEditContact(null)} />
      )}
      {deleteContact && (
        <DeleteConfirmation
          contact={deleteContact}
          loading={deleteLoading}
          onConfirm={handleDelete}
          onCancel={() => setDeleteContact(null)}
        />
      )}
    </div>
  )
}

export default function ContactsPage() {
  return (
    <ToastProvider>
      <ContactsContent />
    </ToastProvider>
  )
}

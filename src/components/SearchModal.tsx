'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  Search, X, Users, Target, DollarSign, CheckSquare,
  Loader2, Building2, ArrowRight
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface SearchResult {
  id: string
  label: string
  sublabel?: string
  href: string
  type: 'contact' | 'lead' | 'deal' | 'task'
}

interface ApiResults {
  contacts: any[]
  leads: any[]
  deals: any[]
  tasks: any[]
}

function groupResults(data: ApiResults): Record<string, SearchResult[]> {
  const groups: Record<string, SearchResult[]> = {}

  if (data.contacts?.length) {
    groups['Contacts'] = data.contacts.map((c) => ({
      id: c.id,
      label: [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email || 'Unknown',
      sublabel: c.email || undefined,
      href: `/contacts/${c.id}`,
      type: 'contact' as const,
    }))
  }
  if (data.leads?.length) {
    groups['Leads'] = data.leads.map((l) => ({
      id: l.id,
      label: l.name || l.email || 'Unnamed Lead',
      sublabel: l.company || l.status || undefined,
      href: `/leads/${l.id}`,
      type: 'lead' as const,
    }))
  }
  if (data.deals?.length) {
    groups['Deals'] = data.deals.map((d) => ({
      id: d.id,
      label: d.title || 'Unnamed Deal',
      sublabel: d.value != null ? `${d.currency} ${Number(d.value).toLocaleString()}` : d.status,
      href: `/deals/${d.id}`,
      type: 'deal' as const,
    }))
  }
  if (data.tasks?.length) {
    groups['Tasks'] = data.tasks.map((t) => ({
      id: t.id,
      label: t.title || 'Untitled Task',
      sublabel: t.status || undefined,
      href: `/tasks/${t.id}`,
      type: 'task' as const,
    }))
  }
  return groups
}

function typeIcon(type: SearchResult['type']) {
  const props = { className: 'h-3.5 w-3.5 shrink-0' }
  switch (type) {
    case 'contact': return <Users {...props} style={{ color: '#60a5fa' }} />
    case 'lead':    return <Target {...props} style={{ color: '#34d399' }} />
    case 'deal':    return <DollarSign {...props} style={{ color: '#fbbf24' }} />
    case 'task':    return <CheckSquare {...props} style={{ color: '#c084fc' }} />
  }
}

function typeBg(type: SearchResult['type']): string {
  switch (type) {
    case 'contact': return 'rgba(59,130,246,0.14)'
    case 'lead':    return 'rgba(16,185,129,0.14)'
    case 'deal':    return 'rgba(245,158,11,0.14)'
    case 'task':    return 'rgba(168,85,247,0.14)'
  }
}

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter()
  const [query, setQuery] = React.useState('')
  const [results, setResults] = React.useState<Record<string, SearchResult[]>>({})
  const [isLoading, setIsLoading] = React.useState(false)
  const [selectedIdx, setSelectedIdx] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  // All results flattened for keyboard navigation
  const allResults = React.useMemo(
    () => Object.values(results).flat(),
    [results]
  )

  // Focus input when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
      setQuery('')
      setResults({})
      setSelectedIdx(0)
    }
  }, [isOpen])

  // Debounced search
  React.useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!query.trim()) {
      setResults({})
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`)
        if (!res.ok) throw new Error('Search failed')
        const data: ApiResults = await res.json()
        setResults(groupResults(data))
        setSelectedIdx(0)
      } catch (err) {
        console.error('Search error:', err)
      } finally {
        setIsLoading(false)
      }
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  // Close on Escape
  React.useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') setSelectedIdx((i) => Math.min(i + 1, allResults.length - 1))
      if (e.key === 'ArrowUp')   setSelectedIdx((i) => Math.max(i - 1, 0))
      if (e.key === 'Enter' && allResults[selectedIdx]) {
        router.push(allResults[selectedIdx].href)
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, allResults, selectedIdx, onClose, router])

  if (!isOpen) return null

  const hasResults = Object.keys(results).length > 0
  const totalResults = allResults.length

  let flatIdx = 0

  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center pt-[12vh]"
      style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl mx-4 rounded-2xl overflow-hidden shadow-2xl"
        style={{
          background: 'linear-gradient(180deg, #0c1050 0%, #080c3a 100%)',
          border: '1px solid rgba(99,102,241,0.28)',
          boxShadow: '0 25px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Row */}
        <div
          className="flex items-center gap-3 px-4 h-14"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
        >
          {isLoading
            ? <Loader2 className="h-5 w-5 animate-spin shrink-0" style={{ color: '#818cf8' }} />
            : <Search className="h-5 w-5 shrink-0" style={{ color: 'rgba(255,255,255,0.35)' }} />
          }
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contacts, leads, deals, tasks…"
            className="flex-1 bg-transparent text-[14px] text-white placeholder:text-white/30 focus:outline-none"
          />
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="hidden sm:inline text-[10px] font-medium px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              ESC
            </span>
            <button
              onClick={onClose}
              className="h-7 w-7 flex items-center justify-center rounded-lg transition-colors"
              style={{ color: 'rgba(255,255,255,0.3)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.7)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.3)' }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="max-h-[420px] overflow-y-auto py-2">
          {!query.trim() && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Search className="h-10 w-10 mb-3" style={{ color: 'rgba(255,255,255,0.1)' }} />
              <p className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>Start typing to search</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>Contacts, leads, deals, tasks…</p>
            </div>
          )}

          {query.trim() && !isLoading && !hasResults && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Search className="h-10 w-10 mb-3" style={{ color: 'rgba(255,255,255,0.1)' }} />
              <p className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>No results for &quot;{query}&quot;</p>
            </div>
          )}

          {hasResults && Object.entries(results).map(([groupName, items]) => (
            <div key={groupName}>
              <p
                className="text-[10px] font-semibold uppercase tracking-widest px-4 pt-3 pb-1.5"
                style={{ color: 'rgba(255,255,255,0.25)' }}
              >
                {groupName}
              </p>
              {items.map((item) => {
                const idx = flatIdx++
                const isSelected = idx === selectedIdx
                return (
                  <button
                    key={item.id}
                    onClick={() => { router.push(item.href); onClose() }}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all"
                    style={{
                      background: isSelected ? 'rgba(99,102,241,0.12)' : 'transparent',
                    }}
                  >
                    <div
                      className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: typeBg(item.type) }}
                    >
                      {typeIcon(item.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-white truncate leading-none">{item.label}</p>
                      {item.sublabel && (
                        <p className="text-[11px] mt-0.5 truncate" style={{ color: 'rgba(255,255,255,0.38)' }}>{item.sublabel}</p>
                      )}
                    </div>
                    {isSelected && <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: '#818cf8' }} />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        {hasResults && (
          <div
            className="px-4 py-2.5 flex items-center justify-between text-[11px]"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.25)' }}
          >
            <span>{totalResults} result{totalResults !== 1 ? 's' : ''}</span>
            <span className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.07)' }}>↑↓</span> navigate
              <span className="px-1.5 py-0.5 rounded ml-1" style={{ background: 'rgba(255,255,255,0.07)' }}>↵</span> open
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

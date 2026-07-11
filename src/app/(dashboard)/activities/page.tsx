'use client'

import * as React from 'react'
import { Plus, Search, Phone, Mail, Users, Trash2, Activity as ActivityIcon, FileText, CheckSquare, DollarSign } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { ActivityFormModal } from './activity-form-modal'
import { DeleteConfirmation } from './delete-confirmation'
import { ToastProvider, useToast } from './toast'
import type { Activity, ActivityType } from './types'
import { groupActivitiesByDate, formatTime, getActivityColor, getActivityIcon } from './utils'

type DateFilter = 'all' | 'today' | 'week' | 'month'

// ── Activity type visual config ─────────────────────────────────────────────
function getActivityMeta(type: string): { icon: React.ComponentType<any>; bg: string; color: string } {
  switch (type) {
    case 'call':    return { icon: Phone,         bg: 'rgba(16,185,129,0.14)',  color: '#34d399' }
    case 'email':   return { icon: Mail,          bg: 'rgba(59,130,246,0.14)',  color: '#60a5fa' }
    case 'meeting': return { icon: Users,         bg: 'rgba(168,85,247,0.14)',  color: '#c084fc' }
    case 'note':    return { icon: FileText,      bg: 'rgba(245,158,11,0.14)',  color: '#fbbf24' }
    case 'task':    return { icon: CheckSquare,   bg: 'rgba(99,102,241,0.14)',  color: '#818cf8' }
    case 'deal_change': return { icon: DollarSign, bg: 'rgba(249,115,22,0.14)', color: '#fb923c' }
    default:        return { icon: ActivityIcon,  bg: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.5)' }
  }
}

function MiniStat({ label, value, icon: Icon, accentColor, accentBg }: {
  label: string; value: number; icon: React.ComponentType<any>
  accentColor: string; accentBg: string
}) {
  return (
    <div
      className="flex items-center gap-3 p-4 rounded-xl"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
    >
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

function ActivitiesContent() {
  const { showToast } = useToast()

  const [activities, setActivities]   = React.useState<Activity[]>([])
  const [loading, setLoading]         = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [typeFilter, setTypeFilter]   = React.useState<ActivityType | 'all'>('all')
  const [dateFilter, setDateFilter]   = React.useState<DateFilter>('all')
  const [isFormOpen, setIsFormOpen]   = React.useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false)
  const [activityToDelete, setActivityToDelete] = React.useState<Activity | null>(null)
  const [isDeleting, setIsDeleting]   = React.useState(false)

  const fetchActivities = React.useCallback(async () => {
    try {
      setLoading(true)
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        showToast('error', 'User not authenticated.')
        setLoading(false)
        return
      }

      let workspaceId: string | null = null
      const { data: membership } = await supabase.from('workspace_members').select('workspace_id').eq('user_id', user.id).limit(1).single()
      if (membership?.workspace_id) workspaceId = membership.workspace_id
      else { showToast('error', 'No workspace found.'); return }
      const { data: activityData, error } = await supabase
        .from('activities')
        .select(`*, contact:contacts(first_name, last_name), deal:deals(title)`)
        .eq('workspace_id', workspaceId)
        .order('occurred_at', { ascending: false })
      if (error) throw error
      if (activityData) setActivities(activityData as Activity[])
    } catch (error: any) {
      console.error('Error fetching activities:', error?.message || 'Unknown error')
      showToast('error', 'Failed to load activities.')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  React.useEffect(() => { fetchActivities() }, [fetchActivities])

  const handleDelete = async () => {
    if (!activityToDelete) return
    setIsDeleting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('activities').delete().eq('id', activityToDelete.id)
      if (error) throw error
      showToast('success', 'Activity deleted successfully.')
      fetchActivities()
    } catch (error: any) {
      console.error('Error deleting activity:', error?.message || 'Unknown error')
      showToast('error', 'Failed to delete activity.')
    } finally {
      setIsDeleting(false); setIsDeleteOpen(false); setActivityToDelete(null)
    }
  }

  const filteredActivities = React.useMemo(() => {
    const now = new Date()
    return activities.filter(a => {
      const date = new Date(a.occurred_at)
      if (dateFilter === 'today') { if (date.toDateString() !== now.toDateString()) return false }
      else if (dateFilter === 'week') { const weekAgo = new Date(); weekAgo.setDate(now.getDate() - 7); if (date < weekAgo) return false }
      else if (dateFilter === 'month') { const monthAgo = new Date(); monthAgo.setMonth(now.getMonth() - 1); if (date < monthAgo) return false }
      if (typeFilter !== 'all' && a.type !== typeFilter) return false
      if (searchQuery) {
        const lowerQ = searchQuery.toLowerCase()
        return a.title.toLowerCase().includes(lowerQ) || a.description?.toLowerCase().includes(lowerQ)
      }
      return true
    })
  }, [activities, typeFilter, dateFilter, searchQuery])

  const groupedActivities = React.useMemo(() => groupActivitiesByDate(filteredActivities), [filteredActivities])

  const totalActivities = filteredActivities.length
  const callsCount      = filteredActivities.filter(a => a.type === 'call').length
  const meetingsCount   = filteredActivities.filter(a => a.type === 'meeting').length
  const emailsCount     = filteredActivities.filter(a => a.type === 'email').length

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.22)' }}
          >
            <ActivityIcon className="h-5 w-5" style={{ color: '#34d399' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
              Activities
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(99,102,241,0.14)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }}
              >
                {totalActivities}
              </span>
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>An immutable log of all interactions and system events.</p>
          </div>
        </div>
        <button
          onClick={() => setIsFormOpen(true)}
          className="ax-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Log Activity
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniStat label="Total"    value={totalActivities} icon={ActivityIcon}  accentColor="rgba(255,255,255,0.55)" accentBg="rgba(255,255,255,0.06)" />
        <MiniStat label="Calls"    value={callsCount}      icon={Phone}         accentColor="#34d399" accentBg="rgba(16,185,129,0.14)" />
        <MiniStat label="Meetings" value={meetingsCount}   icon={Users}         accentColor="#c084fc" accentBg="rgba(168,85,247,0.14)" />
        <MiniStat label="Emails"   value={emailsCount}     icon={Mail}          accentColor="#60a5fa" accentBg="rgba(59,130,246,0.14)" />
      </div>

      {/* Toolbar */}
      <div
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'rgba(255,255,255,0.25)' }} />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search activities..."
            className="ax-input h-8 pl-9 pr-3 text-sm"
          />
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as any)}
            className="ax-input h-8 px-3 text-sm cursor-pointer"
            style={{ width: 'auto', paddingRight: '2rem' }}
          >
            <option value="all">All Types</option>
            <option value="call">Calls</option>
            <option value="email">Emails</option>
            <option value="meeting">Meetings</option>
            <option value="note">Notes</option>
            <option value="task">Tasks</option>
            <option value="system">System</option>
          </select>
          <select
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value as any)}
            className="ax-input h-8 px-3 text-sm cursor-pointer"
            style={{ width: 'auto', paddingRight: '2rem' }}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
        </div>
      </div>

      {/* Timeline */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {loading ? (
          <div className="p-6 space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="space-y-2.5">
                <div className="h-3 w-24 ax-skeleton" />
                <div className="flex gap-3 items-start">
                  <div className="h-9 w-9 rounded-xl ax-skeleton shrink-0" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-4 w-2/3 ax-skeleton" />
                    <div className="h-3 w-full ax-skeleton" />
                    <div className="h-3 w-1/2 ax-skeleton" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
            <div className="h-12 w-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <ActivityIcon className="h-6 w-6" style={{ color: 'rgba(255,255,255,0.2)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">No activities found</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
                {searchQuery || typeFilter !== 'all' || dateFilter !== 'all'
                  ? 'Try adjusting your filters.'
                  : 'Log your first activity to get started.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-5 max-w-4xl">
            {Object.entries(groupedActivities).map(([dateLabel, dayActivities]) => (
              <div key={dateLabel} className="mb-8">
                {/* Date group header */}
                <div
                  className="sticky top-0 z-10 flex items-center gap-3 py-2 mb-4"
                  style={{ backdropFilter: 'blur(12px)', background: 'rgba(8,12,48,0.7)' }}
                >
                  <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.07)' }} />
                  <span
                    className="text-[11px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full"
                    style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    {dateLabel}
                  </span>
                  <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.07)' }} />
                </div>

                {/* Timeline items */}
                <div className="relative pl-5 space-y-3">
                  {/* Vertical line */}
                  <div
                    className="absolute left-[10px] top-0 bottom-4 w-px"
                    style={{ background: 'rgba(255,255,255,0.07)' }}
                  />

                  {(dayActivities as Activity[]).map(activity => {
                    const meta = getActivityMeta(activity.type)
                    const Icon = meta.icon

                    return (
                      <div key={activity.id} className="relative group">
                        {/* Timeline dot */}
                        <div
                          className="absolute -left-[15px] top-4 h-4 w-4 rounded-full flex items-center justify-center"
                          style={{ background: meta.bg, border: `2px solid ${meta.color}40` }}
                        >
                          <div className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                        </div>

                        {/* Activity card */}
                        <div
                          className="rounded-xl p-4 transition-all"
                          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)' }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)' }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: meta.bg }}>
                                <Icon className="h-3.5 w-3.5" style={{ color: meta.color }} />
                              </div>
                              <span className="text-[11px] font-semibold uppercase tracking-wide capitalize" style={{ color: meta.color }}>
                                {activity.type.replace('_', ' ')}
                              </span>
                              <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.32)' }}>
                                {formatTime(activity.occurred_at)}
                              </span>
                            </div>
                            <button
                              onClick={() => { setActivityToDelete(activity); setIsDeleteOpen(true) }}
                              className="h-6 w-6 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                              style={{ color: 'rgba(255,255,255,0.35)' }}
                              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)' }}
                              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <a
                            href={`/activities/${activity.id}`}
                            className="block text-sm font-semibold text-white hover:text-indigo-300 transition-colors mt-2"
                          >
                            {activity.title}
                          </a>

                          {activity.description && (
                            <p className="text-xs mt-1 line-clamp-2" style={{ color: 'rgba(255,255,255,0.45)' }}>
                              {activity.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 mt-2.5">
                            {activity.outcome && (
                              <span
                                className="text-[11px] px-2 py-0.5 rounded-md"
                                style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.09)' }}
                              >
                                Outcome: {activity.outcome}
                              </span>
                            )}
                            {activity.duration_minutes && (
                              <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.38)' }}>
                                {activity.duration_minutes} mins
                              </span>
                            )}
                            {(activity.contact || activity.deal) && (
                              <span className="text-[11px] font-medium" style={{ color: '#818cf8' }}>
                                •{' '}
                                {activity.contact
                                  ? `${activity.contact.first_name} ${activity.contact.last_name || ''}`.trim()
                                  : activity.deal?.title}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isFormOpen && (
        <ActivityFormModal
          onClose={() => setIsFormOpen(false)}
          onSuccess={() => { setIsFormOpen(false); fetchActivities(); showToast('success', 'Activity logged successfully.') }}
        />
      )}
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
      />
    </div>
  )
}

export default function ActivitiesPage() {
  return (
    <ToastProvider>
      <ActivitiesContent />
    </ToastProvider>
  )
}

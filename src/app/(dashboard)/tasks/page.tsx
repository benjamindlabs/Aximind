'use client'

import * as React from 'react'
import {
  Plus, Search, CheckSquare, Clock, AlertCircle,
  Check, Edit, Trash2, Calendar, Link2, Target,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { TaskFormModal } from './task-form-modal'
import { DeleteConfirmation } from './delete-confirmation'
import { ToastProvider, useToast } from './toast'
import type { Task, TaskStatus, TaskPriority } from './types'
import { formatDate, getStatusColor, getPriorityColor, isOverdue, isToday, isUpcoming } from './utils'
import { useCan } from '@/hooks/usePermissions'

type ViewTab = 'all' | 'today' | 'upcoming'

function getPriorityStyle(priority: string): React.CSSProperties {
  switch (priority) {
    case 'urgent': return { background: 'rgba(239,68,68,0.14)',  color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }
    case 'high':   return { background: 'rgba(249,115,22,0.14)', color: '#fb923c', border: '1px solid rgba(249,115,22,0.25)' }
    case 'medium': return { background: 'rgba(245,158,11,0.14)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.25)' }
    default:       return { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.1)' }
  }
}
function getStatusStyle(status: string): React.CSSProperties {
  switch (status) {
    case 'completed':   return { background: 'rgba(16,185,129,0.12)',  color: '#34d399', border: '1px solid rgba(16,185,129,0.22)' }
    case 'in_progress': return { background: 'rgba(99,102,241,0.12)',  color: '#818cf8', border: '1px solid rgba(99,102,241,0.22)' }
    case 'cancelled':   return { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.08)' }
    default:            return { background: 'rgba(245,158,11,0.12)',  color: '#fbbf24', border: '1px solid rgba(245,158,11,0.22)' }
  }
}
function getLeftBorderColor(task: Task): string {
  if (task.status === 'completed') return 'rgba(16,185,129,0.4)'
  if (isOverdue(task.due_date, task.status)) return '#ef4444'
  if (isToday(task.due_date)) return '#f59e0b'
  switch (task.priority) {
    case 'urgent': return '#ef4444'
    case 'high':   return '#f97316'
    case 'medium': return '#f59e0b'
    default:       return 'rgba(255,255,255,0.1)'
  }
}

// ── Mini stat widget ──────────────────────────────────────────────────────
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

function TasksContent() {
  const { showToast } = useToast()

  const [tasks, setTasks]             = React.useState<Task[]>([])
  const [loading, setLoading]         = React.useState(true)
  const [activeTab, setActiveTab]     = React.useState<ViewTab>('all')
  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter]   = React.useState<TaskStatus | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = React.useState<TaskPriority | 'all'>('all')
  const [isFormOpen, setIsFormOpen]   = React.useState(false)
  const [formMode, setFormMode]       = React.useState<'add' | 'edit'>('add')
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false)
  const [taskToDelete, setTaskToDelete] = React.useState<Task | null>(null)
  const [isDeleting, setIsDeleting]   = React.useState(false)
  const canDelete = useCan('delete_data')

  const fetchTasks = React.useCallback(async () => {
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
      const { data: taskData, error } = await supabase
        .from('tasks')
        .select(`*, contact:contacts(first_name, last_name), deal:deals(title)`)
        .eq('workspace_id', workspaceId)
        .order('due_date', { ascending: true, nullsFirst: false })
      if (error) throw error
      if (taskData) setTasks(taskData as Task[])
    } catch (error: any) {
      console.error('Error fetching tasks:', error?.message || 'Unknown error')
      showToast('error', 'Failed to load tasks.')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  React.useEffect(() => { fetchTasks() }, [fetchTasks])

  const handleQuickComplete = async (task: Task) => {
    if (task.status === 'completed') return
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: 'completed', completed_at: new Date().toISOString() } : t))
    try {
      const supabase = createClient()
      const { error } = await supabase.from('tasks').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', task.id)
      if (error) throw error
      showToast('success', 'Task completed')
    } catch (error: any) {
      console.error('Error completing task:', error?.message || 'Unknown error')
      showToast('error', 'Failed to complete task.')
      fetchTasks()
    }
  }

  const handleDelete = async () => {
    if (!taskToDelete) return
    setIsDeleting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('tasks').delete().eq('id', taskToDelete.id)
      if (error) throw error
      showToast('success', 'Task deleted successfully.')
      fetchTasks()
    } catch (error: any) {
      console.error('Error deleting task:', error?.message || 'Unknown error')
      showToast('error', 'Failed to delete task.')
    } finally {
      setIsDeleting(false); setIsDeleteOpen(false); setTaskToDelete(null)
    }
  }

  const filteredTasks = React.useMemo(() => {
    return tasks.filter(t => {
      if (activeTab === 'today'    && !isToday(t.due_date))           return false
      if (activeTab === 'upcoming' && !isUpcoming(t.due_date, 7))     return false
      if (statusFilter   !== 'all' && t.status   !== statusFilter)    return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter)  return false
      if (searchQuery) {
        const lowerQ = searchQuery.toLowerCase()
        return t.title.toLowerCase().includes(lowerQ) || t.description?.toLowerCase().includes(lowerQ)
      }
      return true
    })
  }, [tasks, activeTab, statusFilter, priorityFilter, searchQuery])

  const totalTasks     = tasks.length
  const dueTodayCount  = tasks.filter(t => isToday(t.due_date) && t.status !== 'completed' && t.status !== 'cancelled').length
  const completedCount = tasks.filter(t => t.status === 'completed').length
  const overdueCount   = tasks.filter(t => isOverdue(t.due_date, t.status)).length

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(245,158,11,0.22)' }}
          >
            <CheckSquare className="h-5 w-5" style={{ color: '#fbbf24' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
              Tasks
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(99,102,241,0.14)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }}
              >
                {filteredTasks.length}
              </span>
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
              Manage your to-dos, follow-ups, and daily activities.
            </p>
          </div>
        </div>
        <button
          onClick={() => { setFormMode('add'); setSelectedTask(null); setIsFormOpen(true) }}
          className="ax-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </button>
      </div>

      {/* Stat chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniStat label="Total Tasks"  value={totalTasks}     icon={Target}       accentColor="#818cf8" accentBg="rgba(99,102,241,0.14)" />
        <MiniStat label="Due Today"    value={dueTodayCount}  icon={Clock}        accentColor="#fb923c" accentBg="rgba(249,115,22,0.14)" />
        <MiniStat label="Completed"    value={completedCount} icon={Check}        accentColor="#34d399" accentBg="rgba(16,185,129,0.14)" />
        <MiniStat label="Overdue"      value={overdueCount}   icon={AlertCircle}  accentColor="#f87171" accentBg="rgba(239,68,68,0.14)" />
      </div>

      {/* Toolbar */}
      <div
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)' }}>
          {(['all', 'today', 'upcoming'] as ViewTab[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
              style={activeTab === tab
                ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', boxShadow: '0 2px 8px rgba(99,102,241,0.3)' }
                : { color: 'rgba(255,255,255,0.5)' }
              }
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === 'today' && dueTodayCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px]" style={{ background: 'rgba(249,115,22,0.3)', color: '#fb923c' }}>
                  {dueTodayCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
          {/* Search */}
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'rgba(255,255,255,0.25)' }} />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="ax-input h-8 pl-9 pr-3 text-sm"
            />
          </div>
          {/* Status select */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="ax-input h-8 px-3 text-sm cursor-pointer w-auto"
            style={{ width: 'auto', paddingRight: '2.5rem' }}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          {/* Priority select */}
          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value as any)}
            className="ax-input h-8 px-3 text-sm cursor-pointer w-auto"
            style={{ width: 'auto', paddingRight: '2.5rem' }}
          >
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {loading ? (
          <div className="p-5 space-y-2.5">
            {[...Array(5)].map((_, i) => <div key={i} className="h-16 ax-skeleton rounded-xl" />)}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
            <div className="h-12 w-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <CheckSquare className="h-6 w-6" style={{ color: 'rgba(255,255,255,0.2)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">No tasks found</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
                {searchQuery || statusFilter !== 'all' || priorityFilter !== 'all'
                  ? 'Try adjusting your filters.'
                  : 'Get started by adding your first task.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
            {filteredTasks.map(task => {
              const completed = task.status === 'completed'
              const overdue   = isOverdue(task.due_date, task.status)

              return (
                <div
                  key={task.id}
                  className="flex items-start gap-3.5 px-4 py-3.5 group transition-all"
                  style={{
                    borderLeft: `3px solid ${getLeftBorderColor(task)}`,
                    opacity: completed ? 0.65 : 1,
                    background: overdue ? 'rgba(239,68,68,0.03)' : 'transparent',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = overdue ? 'rgba(239,68,68,0.05)' : 'rgba(255,255,255,0.02)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = overdue ? 'rgba(239,68,68,0.03)' : 'transparent' }}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => handleQuickComplete(task)}
                    disabled={completed}
                    className="h-5 w-5 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer"
                    style={completed
                      ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none' }
                      : { background: 'transparent', border: '1.5px solid rgba(255,255,255,0.2)' }
                    }
                    onMouseEnter={e => { if (!completed) (e.currentTarget as HTMLElement).style.borderColor = '#818cf8' }}
                    onMouseLeave={e => { if (!completed) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.2)' }}
                  >
                    {completed && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start gap-2">
                      <a
                        href={`/tasks/${task.id}`}
                        className="text-sm font-medium leading-snug transition-colors"
                        style={{ color: completed ? 'rgba(255,255,255,0.35)' : '#f1f5f9', textDecoration: completed ? 'line-through' : 'none' }}
                      >
                        {task.title}
                      </a>
                      <span className="ax-badge text-[11px] font-semibold capitalize" style={getPriorityStyle(task.priority)}>
                        {task.priority}
                      </span>
                      <span className="ax-badge text-[11px] font-medium capitalize" style={getStatusStyle(task.status)}>
                        {task.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                      {task.due_date && (
                        <span
                          className="flex items-center gap-1 text-[11px]"
                          style={{ color: overdue ? '#f87171' : isToday(task.due_date) ? '#fbbf24' : 'rgba(255,255,255,0.38)' }}
                        >
                          <Calendar className="h-3 w-3" />
                          {formatDate(task.due_date, true)}
                        </span>
                      )}
                      {(task.contact || task.deal) && (
                        <span className="flex items-center gap-1 text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>
                          <Link2 className="h-3 w-3" />
                          {task.contact
                            ? `${task.contact.first_name} ${task.contact.last_name || ''}`.trim()
                            : task.deal?.title}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      onClick={() => { setSelectedTask(task); setFormMode('edit'); setIsFormOpen(true) }}
                      className="h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                      style={{ color: 'rgba(255,255,255,0.35)' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#818cf8'; (e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.12)' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                    {canDelete && (
                      <button
                        onClick={() => { setTaskToDelete(task); setIsDeleteOpen(true) }}
                        className="h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                        style={{ color: 'rgba(255,255,255,0.35)' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {isFormOpen && (
        <TaskFormModal
          mode={formMode} task={selectedTask}
          onClose={() => setIsFormOpen(false)}
          onSuccess={() => {
            setIsFormOpen(false); fetchTasks()
            showToast('success', formMode === 'add' ? 'Task created successfully.' : 'Task updated successfully.')
          }}
        />
      )}
      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        itemName={taskToDelete?.title}
      />
    </div>
  )
}

export default function TasksPage() {
  return (
    <ToastProvider>
      <TasksContent />
    </ToastProvider>
  )
}

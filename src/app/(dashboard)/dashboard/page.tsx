'use client'

import * as React from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Users,
  Target,
  DollarSign,
  CheckSquare,
  Activity,
  Calendar,
  ArrowUpRight,
  TrendingUp,
  RefreshCw,
  Loader2,
  Phone,
  Mail,
  FileText,
  Settings,
  ArrowRight,
  CheckCircle2,
  XCircle,
  X,
  Zap,
  Clock,
  BarChart2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { trackEvent } from '@/lib/posthog'

// ── Types ─────────────────────────────────────────────────────────────────
interface DashboardActivity {
  id: string
  type: string
  title: string
  description: string | null
  occurred_at: string | null
  created_at: string
  contact?: { first_name: string; last_name: string | null } | null
  lead?: { title: string } | null
  deal?: { title: string } | null
}
interface DashboardTask {
  id: string
  title: string
  priority: string
  status: string
  due_date: string | null
}
interface StageSummary {
  id: string
  name: string
  dealCount: number
  totalValue: number
  proportion: number
  color: string
}
interface Toast {
  id: string
  type: 'success' | 'error'
  message: string
}

// ── Visual helpers ─────────────────────────────────────────────────────────
function getActivityMeta(type: string): { icon: React.ComponentType<any>; bg: string; color: string } {
  switch (type) {
    case 'call':    return { icon: Phone,      bg: 'rgba(16,185,129,0.14)',  color: '#34d399' }
    case 'email':   return { icon: Mail,       bg: 'rgba(59,130,246,0.14)',  color: '#60a5fa' }
    case 'meeting': return { icon: Users,      bg: 'rgba(168,85,247,0.14)',  color: '#c084fc' }
    case 'note':    return { icon: FileText,   bg: 'rgba(245,158,11,0.14)',  color: '#fbbf24' }
    case 'task':    return { icon: CheckSquare,bg: 'rgba(99,102,241,0.14)',  color: '#818cf8' }
    case 'deal_change': return { icon: DollarSign, bg: 'rgba(249,115,22,0.14)', color: '#fb923c' }
    case 'stage_change':return { icon: ArrowRight, bg: 'rgba(236,72,153,0.14)', color: '#f472b6' }
    case 'lead_change': return { icon: Target,     bg: 'rgba(6,182,212,0.14)',  color: '#22d3ee' }
    default:        return { icon: Settings,   bg: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.5)' }
  }
}

function getPriorityStyle(priority: string): React.CSSProperties {
  switch (priority) {
    case 'urgent': return { background: 'rgba(239,68,68,0.14)',  color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }
    case 'high':   return { background: 'rgba(249,115,22,0.14)', color: '#fb923c', border: '1px solid rgba(249,115,22,0.25)' }
    case 'medium': return { background: 'rgba(245,158,11,0.14)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.25)' }
    default:       return { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.1)' }
  }
}

function getStageColorClass(stage: any, index: number): string {
  const fallback = ['bg-indigo-500','bg-blue-500','bg-cyan-500','bg-emerald-500','bg-amber-500','bg-rose-500']
  if (stage?.color) {
    if (stage.color.startsWith('#') || stage.color.startsWith('rgb')) return stage.color
    if (stage.color.includes('bg-')) return stage.color
    return `bg-${stage.color}-500`
  }
  return fallback[index % fallback.length]
}

// ── Stat widget ────────────────────────────────────────────────────────────
interface StatWidgetProps {
  label: string
  value: number
  icon: React.ComponentType<any>
  accentColor: string
  accentBg: string
}
function StatWidget({ label, value, icon: Icon, accentColor, accentBg }: StatWidgetProps) {
  return (
    <div
      className="relative flex items-center gap-3.5 p-4 rounded-xl overflow-hidden group cursor-default"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', transition: 'all 0.2s' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
    >
      <div
        className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110"
        style={{ background: accentBg }}
      >
        <Icon className="h-4.5 w-4.5" style={{ color: accentColor }} />
      </div>
      <div className="min-w-0">
        <div className="text-xl font-bold text-white leading-none">{value.toLocaleString()}</div>
        <div className="text-[11.5px] mt-0.5 leading-none" style={{ color: 'rgba(255,255,255,0.45)' }}>{label}</div>
      </div>
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at 20% 50%, ${accentBg} 0%, transparent 60%)` }}
      />
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [userName, setUserName] = React.useState<string>('Guest')
  const [greeting, setGreeting] = React.useState<string>('Good morning')
  const [loading, setLoading]   = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [toasts, setToasts]     = React.useState<Toast[]>([])

  const showToast = React.useCallback((type: 'success' | 'error', message: string) => {
    const id = Math.random().toString(36).substring(7)
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => { setToasts(prev => prev.filter(t => t.id !== id)) }, 3500)
  }, [])

  const dismissToast = React.useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const [stats, setStats] = React.useState({ contacts: 0, leads: 0, deals: 0, tasks: 0 })
  const [activities, setActivities] = React.useState<DashboardActivity[]>([])
  const [tasks, setTasks] = React.useState<DashboardTask[]>([])
  const [pipelineOverview, setPipelineOverview] = React.useState<StageSummary[]>([])

  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  }
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now  = new Date()
    const s    = Math.floor((now.getTime() - date.getTime()) / 1000)
    if (s < 60)  return 'Just now'
    const m = Math.floor(s / 60);  if (m < 60) return `${m}m ago`
    const h = Math.floor(m / 60);  if (h < 24) return `${h}h ago`
    const d = Math.floor(h / 24);  if (d === 1) return 'Yesterday'
    if (d < 7) return `${d}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  const formatTaskDueDate = (dateString: string | null) => {
    if (!dateString) return 'No date'
    const date     = new Date(dateString)
    const today    = new Date()
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1)
    if (date.toDateString() === today.toDateString())    return 'Today'
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow'
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  const isToday = (dateString: string | null) => {
    if (!dateString) return false
    const date = new Date(dateString); const today = new Date()
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()
  }
  const formatCurrency = (value: number, currency = 'USD') =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value)

  const fetchDashboardData = React.useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true)
    const supabase = createClient()
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false); setRefreshing(false); return
      }

      const { data: membership, error: membershipError } = await supabase
        .from('workspace_members').select('workspace_id').eq('user_id', user.id).limit(1).single()
      if (membershipError || !membership?.workspace_id) {
        showToast('error', 'No workspace found. Please build one first.')
        setLoading(false); setRefreshing(false); return
      }
      const workspaceId = membership.workspace_id
      setGreeting(getGreeting())
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).single()
      const fullName = profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'
      setUserName(fullName)
      const contactsPromise     = supabase.from('contacts').select('*', { count: 'exact', head: true }).eq('workspace_id', workspaceId)
      const leadsPromise        = supabase.from('leads').select('*', { count: 'exact', head: true }).eq('workspace_id', workspaceId).in('status', ['new', 'contacted', 'qualified'])
      const dealsPromise        = supabase.from('deals').select('*', { count: 'exact', head: true }).eq('workspace_id', workspaceId).eq('status', 'open')
      const startOfTodayVal = new Date(); startOfTodayVal.setHours(0, 0, 0, 0)
      const endOfTodayVal   = new Date(); endOfTodayVal.setHours(23, 59, 59, 999)
      const tasksDueTodayPromise = supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('workspace_id', workspaceId).in('status', ['pending', 'in_progress']).gte('due_date', startOfTodayVal.toISOString()).lte('due_date', endOfTodayVal.toISOString())
      const activitiesPromise   = supabase.from('activities').select(`id, type, title, description, occurred_at, created_at, contact:contacts(first_name, last_name), deal:deals(title)`).eq('workspace_id', workspaceId).order('created_at', { ascending: false }).limit(5)
      const startOfTodayUpcoming = new Date(); startOfTodayUpcoming.setHours(0, 0, 0, 0)
      const upcomingTasksPromise = supabase.from('tasks').select('id, title, priority, status, due_date').eq('workspace_id', workspaceId).in('status', ['pending', 'in_progress']).gte('due_date', startOfTodayUpcoming.toISOString()).order('due_date', { ascending: true }).limit(6)
      const pipelinesPromise = supabase.from('pipelines').select('id').eq('workspace_id', workspaceId).eq('is_default', true).limit(1).maybeSingle()
      const { data: defaultPipeline } = await pipelinesPromise
      let currentPipelineId = defaultPipeline?.id
      if (!currentPipelineId) {
        const { data: fallbackPipeline } = await supabase.from('pipelines').select('id').eq('workspace_id', workspaceId).limit(1).maybeSingle()
        currentPipelineId = fallbackPipeline?.id
      }
      let pipelineStagesPromise: any = null, pipelineDealsPromise: any = null
      if (currentPipelineId) {
        pipelineStagesPromise = supabase.from('pipeline_stages').select('*').eq('pipeline_id', currentPipelineId).order('position', { ascending: true })
        pipelineDealsPromise  = supabase.from('deals').select('*').eq('workspace_id', workspaceId).eq('pipeline_id', currentPipelineId).eq('status', 'open')
      }
      const [contactsRes, leadsRes, dealsRes, tasksCountRes, activitiesRes, upcomingTasksRes, stagesRes, dealsForPipelineRes] = await Promise.all([
        contactsPromise, leadsPromise, dealsPromise, tasksDueTodayPromise, activitiesPromise, upcomingTasksPromise,
        pipelineStagesPromise || Promise.resolve({ data: null, error: null }),
        pipelineDealsPromise  || Promise.resolve({ data: null, error: null }),
      ])
      setStats({ contacts: contactsRes.count || 0, leads: leadsRes.count || 0, deals: dealsRes.count || 0, tasks: tasksCountRes.count || 0 })
      setActivities(activitiesRes.data ? (activitiesRes.data as unknown as DashboardActivity[]) : [])
      setTasks(upcomingTasksRes.data ? (upcomingTasksRes.data as unknown as DashboardTask[]) : [])
      if (stagesRes?.data && dealsForPipelineRes?.data) {
        const stages = stagesRes.data; const openDeals = dealsForPipelineRes.data
        const dealsByStage: Record<string, typeof openDeals> = {}
        openDeals.forEach((deal: any) => { if (!dealsByStage[deal.stage_id]) dealsByStage[deal.stage_id] = []; dealsByStage[deal.stage_id].push(deal) })
        const stageSummaries: StageSummary[] = stages.map((stage: any, idx: any) => {
          const stageDeals = dealsByStage[stage.id] || []
          return { id: stage.id, name: stage.name, dealCount: stageDeals.length, totalValue: stageDeals.reduce((s: number, d: any) => s + (d.value || 0), 0), proportion: 0, color: getStageColorClass(stage, idx) }
        })
        const totalPipelineValue = stageSummaries.reduce((s, st) => s + st.totalValue, 0)
        stageSummaries.forEach(s => { s.proportion = totalPipelineValue > 0 ? (s.totalValue / totalPipelineValue) * 100 : 0 })
        setPipelineOverview(stageSummaries.slice(0, 6))
      } else {
        setPipelineOverview([])
      }
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err?.message || 'Unknown error')
      showToast('error', 'Failed to reload dashboard statistics.')
    } finally {
      setLoading(false); setRefreshing(false)
    }
  }, [showToast])

  React.useEffect(() => { fetchDashboardData() }, [fetchDashboardData])

  const handleQuickCompleteTask = async (taskId: string) => {
    const taskToComplete = tasks.find(t => t.id === taskId)
    setTasks(prev => prev.filter(t => t.id !== taskId))
    if (taskToComplete && isToday(taskToComplete.due_date)) {
      setStats(prev => ({ ...prev, tasks: Math.max(0, prev.tasks - 1) }))
    }
    try {
      const supabase = createClient()
      const { error } = await supabase.from('tasks').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', taskId)
      if (error) throw error
      showToast('success', 'Task marked as completed.')
    } catch (err: any) {
      console.error('Error completing task:', err?.message || 'Unknown error')
      showToast('error', 'Failed to update task status.')
      fetchDashboardData(true)
    }
  }

  const handleRefresh = () => fetchDashboardData(true)

  const totalPipelineValue = pipelineOverview.reduce((s, st) => s + st.totalValue, 0)

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">

      {/* ── Toasts ─────────────────────────────────────────────────────── */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl min-w-[300px] max-w-[400px] ax-toast-in',
            )}
            style={{
              background: toast.type === 'success' ? 'rgba(6,24,16,0.92)' : 'rgba(30,6,6,0.92)',
              border: `1px solid ${toast.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              backdropFilter: 'blur(16px)',
            }}
          >
            {toast.type === 'success'
              ? <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: '#34d399' }} />
              : <XCircle    className="h-4 w-4 shrink-0" style={{ color: '#f87171' }} />
            }
            <p className="text-sm font-medium flex-1" style={{ color: toast.type === 'success' ? '#a7f3d0' : '#fca5a5' }}>
              {toast.message}
            </p>
            <button onClick={() => dismissToast(toast.id)} className="h-5 w-5 rounded flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer shrink-0">
              <X className="h-3 w-3 text-white/40" />
            </button>
          </div>
        ))}
      </div>

      {/* ── HERO HEADER ────────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-5 md:p-6"
        style={{ background: 'rgba(255,255,255,0.045)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            {loading ? (
              <div className="h-7 w-56 ax-skeleton mb-2" />
            ) : (
              <h1 className="text-xl md:text-2xl font-bold text-white">
                {greeting}, {userName} 👋
              </h1>
            )}
            <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Here&apos;s what&apos;s happening with your business today.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => { trackEvent('test_click', { page: 'dashboard' }); showToast('success', 'PostHog event tracked!') }}
              className="ax-btn-primary px-3.5 py-2 text-xs cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5 inline mr-1" />
              Test Event
            </button>
            <button
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="ax-btn-ghost px-3.5 py-2 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {refreshing
                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                : <RefreshCw className="h-3.5 w-3.5" />
              }
              Refresh
            </button>
          </div>
        </div>

        {/* KPI widgets */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-16 ax-skeleton rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatWidget label="Total Contacts"  value={stats.contacts} icon={Users}       accentColor="#60a5fa" accentBg="rgba(59,130,246,0.14)" />
            <StatWidget label="Active Leads"    value={stats.leads}    icon={Target}      accentColor="#34d399" accentBg="rgba(16,185,129,0.14)" />
            <StatWidget label="Open Deals"      value={stats.deals}    icon={DollarSign}  accentColor="#fbbf24" accentBg="rgba(245,158,11,0.14)" />
            <StatWidget label="Tasks Due Today" value={stats.tasks}    icon={CheckSquare} accentColor="#c084fc" accentBg="rgba(168,85,247,0.14)" />
          </div>
        )}
      </div>

      {/* ── MIDDLE ROW — Pipeline + Activities ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Pipeline Overview (3 cols) */}
        <div
          className="lg:col-span-3 rounded-2xl p-5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)' }}
        >
          <div className="flex items-start justify-between mb-5">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <BarChart2 className="h-4 w-4" style={{ color: '#818cf8' }} />
                <h3 className="text-sm font-semibold text-white">Sales Pipeline</h3>
              </div>
              {!loading && totalPipelineValue > 0 && (
                <p className="text-2xl font-bold text-white mt-1">
                  {formatCurrency(totalPipelineValue)}
                  <span className="text-sm font-normal ml-2" style={{ color: 'rgba(255,255,255,0.4)' }}>
                    total value
                  </span>
                </p>
              )}
            </div>
            <a
              href="/deals"
              className="text-xs flex items-center gap-1 transition-colors"
              style={{ color: '#818cf8' }}
            >
              View deals <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-3.5 w-36 ax-skeleton" />
                  <div className="h-2.5 w-full ax-skeleton rounded-full" />
                </div>
              ))}
            </div>
          ) : pipelineOverview.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                <TrendingUp className="h-5 w-5" style={{ color: 'rgba(255,255,255,0.3)' }} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">No deals in pipeline</p>
                <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.35)' }}>
                  Create deals to see your pipeline overview.
                </p>
              </div>
              <a href="/deals" className="text-xs font-medium px-3 py-1.5 rounded-lg ax-btn-primary cursor-pointer">
                Add First Deal
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {pipelineOverview.map((stage) => {
                const isTailwindClass = stage.color.startsWith('bg-')
                return (
                  <div key={stage.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white">{stage.name}</span>
                        <span
                          className="text-[11px] px-1.5 py-0.5 rounded-md font-medium"
                          style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.5)' }}
                        >
                          {stage.dealCount} {stage.dealCount === 1 ? 'deal' : 'deals'}
                        </span>
                      </div>
                      <span className="text-sm font-bold text-white">{formatCurrency(stage.totalValue)}</span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div
                        className={cn('h-full rounded-full transition-all duration-700', isTailwindClass ? stage.color : '')}
                        style={{
                          width: `${Math.max(stage.proportion, 2)}%`,
                          backgroundColor: !isTailwindClass ? stage.color : undefined,
                          opacity: 0.85,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Recent Activities (2 cols) */}
        <div
          className="lg:col-span-2 rounded-2xl p-5 flex flex-col"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4" style={{ color: '#34d399' }} />
              <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
            </div>
            <a href="/activities" className="text-xs flex items-center gap-1 transition-colors" style={{ color: '#34d399' }}>
              View all <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className="h-8 w-8 rounded-lg ax-skeleton shrink-0" />
                  <div className="flex-1 space-y-1.5 pt-1">
                    <div className="h-3 w-3/4 ax-skeleton" />
                    <div className="h-2.5 w-1/3 ax-skeleton" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-2">
              <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <Activity className="h-5 w-5" style={{ color: 'rgba(255,255,255,0.25)' }} />
              </div>
              <p className="text-sm font-medium text-white">No activities yet</p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>Activities will appear here as your team works.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {activities.map((act) => {
                const meta = getActivityMeta(act.type)
                const Icon = meta.icon
                return (
                  <div
                    key={act.id}
                    className="flex items-start gap-3 p-2.5 rounded-xl transition-all duration-150 group"
                    style={{ borderRadius: '10px' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                  >
                    <div
                      className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      style={{ background: meta.bg }}
                    >
                      <Icon className="h-3.5 w-3.5" style={{ color: meta.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={`/activities/${act.id}`}
                          className="text-[13px] font-medium text-white hover:text-indigo-300 transition-colors line-clamp-1"
                        >
                          {act.title}
                        </a>
                        <span className="text-[11px] shrink-0" style={{ color: 'rgba(255,255,255,0.35)' }}>
                          {formatTimeAgo(act.created_at)}
                        </span>
                      </div>
                      {act.contact && (
                        <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                          {act.contact.first_name} {act.contact.last_name || ''}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── UPCOMING TASKS ──────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-5"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" style={{ color: '#fbbf24' }} />
            <h3 className="text-sm font-semibold text-white">Upcoming Tasks</h3>
          </div>
          <a href="/tasks" className="text-xs flex items-center gap-1 transition-colors" style={{ color: '#fbbf24' }}>
            View all <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[...Array(3)].map((_, i) => <div key={i} className="h-16 ax-skeleton rounded-xl" />)}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-2">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <CheckSquare className="h-5 w-5" style={{ color: 'rgba(255,255,255,0.25)' }} />
            </div>
            <p className="text-sm font-medium text-white">All caught up!</p>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>No upcoming tasks. You&apos;re completely up to date.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {tasks.map((task) => {
              const isOverdue = task.due_date && new Date(task.due_date) < new Date() && !isToday(task.due_date)
              return (
                <div
                  key={task.id}
                  className="flex items-start gap-3 p-3.5 rounded-xl group"
                  style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.06)', transition: 'all 0.18s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.065)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.1)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.035)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)' }}
                >
                  <input
                    type="checkbox"
                    onChange={() => handleQuickCompleteTask(task.id)}
                    className="mt-0.5 h-4 w-4 rounded cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <a
                      href={`/tasks/${task.id}`}
                      className="text-sm font-medium text-white hover:text-indigo-300 transition-colors block truncate"
                    >
                      {task.title}
                    </a>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span
                        className="text-[11px] flex items-center gap-1"
                        style={{ color: isOverdue ? '#f87171' : 'rgba(255,255,255,0.4)' }}
                      >
                        <Clock className="h-3 w-3" />
                        {formatTaskDueDate(task.due_date)}
                      </span>
                      <span
                        className="text-[11px] px-2 py-0.5 rounded-full font-semibold capitalize"
                        style={getPriorityStyle(task.priority)}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

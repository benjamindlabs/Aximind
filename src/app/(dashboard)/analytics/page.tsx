'use client'

import * as React from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, AreaChart, Area,
} from 'recharts'
import {
  DollarSign, Target, TrendingUp, Activity, AlertCircle,
  Loader2, ArrowUpRight, ArrowDownRight, CheckCircle,
  Calendar, Filter,
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────
type SummaryData = {
  total_deals: number; total_won_deals: number; total_lost_deals: number
  total_revenue: number; conversion_rate: number; average_deal_size: number
}
type RevenueData   = { label: string; revenue: number }
type PipelineData  = { stage: string; count: number; value: number }
type DealData      = { id: string; title: string; value: number; status: string; expected_close_date: string }
type ActivityData  = { id: string; type: string; title: string; occurred_at: string; contact: { first_name: string; last_name: string } | null; lead: { title: string } | null; deal: { title: string } | null }

const formatCurrency = (a: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(a)

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

// ── Custom tooltips ────────────────────────────────────────────────────────
const RevenueTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'rgba(8,12,50,0.96)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '10px 14px', backdropFilter: 'blur(12px)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
      <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginBottom: 4 }}>{label}</p>
      <p style={{ color: '#818cf8', fontWeight: 700, fontSize: 15 }}>{formatCurrency(payload[0].value)}</p>
    </div>
  )
}
const PipelineTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'rgba(8,12,50,0.96)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '10px 14px', backdropFilter: 'blur(12px)' }}>
      <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginBottom: 4 }}>{label}</p>
      <p style={{ color: '#34d399', fontWeight: 700 }}>{payload[0].value} deals</p>
    </div>
  )
}

// ── KPI Hero Card ──────────────────────────────────────────────────────────
interface KPICardProps {
  label: string; value: string; subText: string; icon: React.ComponentType<any>
  accentColor: string; accentBg: string; trend?: number
}
function KPICard({ label, value, subText, icon: Icon, accentColor, accentBg, trend }: KPICardProps) {
  const positive = trend === undefined || trend >= 0
  return (
    <div
      className="rounded-2xl p-5 relative overflow-hidden group"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)', transition: 'all 0.2s' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
    >
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ background: `radial-gradient(ellipse at 100% 0%, ${accentBg} 0%, transparent 60%)` }}
      />
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.4)' }}>{label}</p>
        <div className="h-8 w-8 rounded-xl flex items-center justify-center" style={{ background: accentBg }}>
          <Icon className="h-4 w-4" style={{ color: accentColor }} />
        </div>
      </div>
      <p className="text-2xl font-bold text-white mb-1">{value}</p>
      <div className="flex items-center gap-1.5">
        {trend !== undefined && (
          <span className="flex items-center gap-0.5 text-xs font-semibold" style={{ color: positive ? '#34d399' : '#f87171' }}>
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.38)' }}>{subText}</p>
      </div>
    </div>
  )
}

// ── Date range tabs ────────────────────────────────────────────────────────
const DATE_RANGES = [
  { value: '7',   label: '7D' },
  { value: '30',  label: '30D' },
  { value: '90',  label: '90D' },
  { value: '365', label: '12M' },
]

export default function AnalyticsDashboard() {
  const [dateRange, setDateRange] = React.useState('365')
  const [summary,   setSummary]   = React.useState<SummaryData | null>(null)
  const [revenue,   setRevenue]   = React.useState<RevenueData[]>([])
  const [pipeline,  setPipeline]  = React.useState<PipelineData[]>([])
  const [topDeals,  setTopDeals]  = React.useState<DealData[]>([])
  const [activities,setActivities]= React.useState<ActivityData[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error,     setError]     = React.useState<string | null>(null)

  const fetchData = React.useCallback(async () => {
    setIsLoading(true); setError(null)
    try {
      const [sumRes, revRes, pipeRes, dealsRes, actRes] = await Promise.all([
        fetch('/api/analytics/summary'),
        fetch(`/api/analytics/revenue?days=${dateRange}`),
        fetch('/api/analytics/pipeline'),
        fetch('/api/analytics/top-deals'),
        fetch('/api/analytics/recent-activity'),
      ])
      if (!sumRes.ok || !revRes.ok || !pipeRes.ok || !dealsRes.ok || !actRes.ok)
        throw new Error('Failed to fetch analytics data')
      setSummary(await sumRes.json())
      setRevenue(await revRes.json())
      setPipeline(await pipeRes.json())
      setTopDeals(await dealsRes.json())
      setActivities(await actRes.json())
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'An error occurred while loading analytics')
    } finally {
      setIsLoading(false)
    }
  }, [dateRange])

  React.useEffect(() => { fetchData() }, [fetchData])

  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
        <div className="h-14 w-14 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <AlertCircle className="h-7 w-7" style={{ color: '#f87171' }} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white mb-1">Failed to load analytics</h2>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>{error}</p>
        </div>
        <button onClick={fetchData} className="ax-btn-primary px-4 py-2 text-sm cursor-pointer">Try Again</button>
      </div>
    )
  }

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Analytics</h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>Track your business intelligence and pipeline trends.</p>
        </div>

        {/* Period selector — pill tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {DATE_RANGES.map(r => (
            <button
              key={r.value}
              onClick={() => setDateRange(r.value)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
              style={dateRange === r.value
                ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', boxShadow: '0 2px 8px rgba(99,102,241,0.35)' }
                : { color: 'rgba(255,255,255,0.45)' }
              }
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────────────── */}
      {isLoading && !summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 ax-skeleton rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard label="Total Revenue"    value={formatCurrency(summary?.total_revenue || 0)}          subText="From won deals"          icon={DollarSign}  accentColor="#818cf8" accentBg="rgba(99,102,241,0.14)"  />
          <KPICard label="Deals Won"        value={String(summary?.total_won_deals || 0)}                subText={`of ${summary?.total_deals || 0} total`} icon={CheckCircle} accentColor="#34d399" accentBg="rgba(16,185,129,0.14)"  />
          <KPICard label="Win Rate"         value={`${(summary?.conversion_rate || 0).toFixed(1)}%`}    subText="Conversion rate"         icon={Activity}    accentColor="#c084fc" accentBg="rgba(168,85,247,0.14)"  />
          <KPICard label="Avg Deal Size"    value={formatCurrency(summary?.average_deal_size || 0)}      subText="Per won deal"            icon={TrendingUp}  accentColor="#60a5fa" accentBg="rgba(59,130,246,0.14)"  />
        </div>
      )}

      {/* ── Revenue Area Chart ──────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-5"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)' }}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-sm font-semibold text-white">Revenue Over Time</h3>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
              {dateRange === '365' ? 'Monthly revenue from won deals' : `Trend for the last ${dateRange} days`}
            </p>
          </div>
          {!isLoading && revenue.length > 0 && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg" style={{ background: 'rgba(99,102,241,0.14)', color: '#818cf8' }}>
              {revenue.length} periods
            </span>
          )}
        </div>
        <div style={{ height: 280 }}>
          {isLoading ? (
            <div className="w-full h-full ax-skeleton rounded-xl" />
          ) : revenue.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minHeight={0} minWidth={0}>
              <AreaChart data={revenue} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.22)" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                <YAxis stroke="rgba(255,255,255,0.22)" fontSize={11} tickLine={false} axisLine={false} dx={-8}
                  tickFormatter={(v) => `$${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`} />
                <Tooltip content={<RevenueTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }} />
                <Area type="monotone" dataKey="revenue" stroke="#818cf8" strokeWidth={2.5}
                  fill="url(#revGradient)" dot={false}
                  activeDot={{ r: 5, fill: '#6366f1', stroke: '#c7d2fe', strokeWidth: 2 }}
                  animationDuration={1400} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center" style={{ color: 'rgba(255,255,255,0.25)' }}>
              <DollarSign className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">No revenue data for this period</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Pipeline + Top Deals ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Pipeline funnel */}
        <div
          className="rounded-2xl p-5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)' }}
        >
          <h3 className="text-sm font-semibold text-white mb-1">Pipeline Funnel</h3>
          <p className="text-xs mb-5" style={{ color: 'rgba(255,255,255,0.4)' }}>Open deals per stage</p>
          <div style={{ height: 260 }}>
            {isLoading ? (
              <div className="w-full h-full ax-skeleton rounded-xl" />
            ) : pipeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minHeight={0} minWidth={0}>
                <BarChart data={pipeline} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                  <XAxis type="number" stroke="rgba(255,255,255,0.22)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="stage" stroke="rgba(255,255,255,0.45)" fontSize={11} tickLine={false} axisLine={false} width={80} />
                  <Tooltip content={<PipelineTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Bar dataKey="count" fill="url(#barGradient)" radius={[0, 6, 6, 0]} animationDuration={1400}>
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%"   stopColor="#6366f1" />
                        <stop offset="100%" stopColor="#8b5cf6" />
                      </linearGradient>
                    </defs>
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center" style={{ color: 'rgba(255,255,255,0.25)' }}>
                <Target className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">No active pipeline data</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Deals */}
        <div
          className="rounded-2xl p-5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)' }}
        >
          <h3 className="text-sm font-semibold text-white mb-1">Top Deals</h3>
          <p className="text-xs mb-4" style={{ color: 'rgba(255,255,255,0.4)' }}>Highest value opportunities</p>
          {isLoading ? (
            <div className="space-y-2.5">
              {[...Array(5)].map((_, i) => <div key={i} className="h-12 ax-skeleton rounded-xl" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="ax-table">
                <thead>
                  <tr>
                    <th className="text-left">Deal</th>
                    <th className="text-left">Value</th>
                    <th className="text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {topDeals.length > 0 ? topDeals.map((deal) => (
                    <tr key={deal.id}>
                      <td className="font-medium text-white">{deal.title}</td>
                      <td style={{ color: '#34d399', fontWeight: 600 }}>{formatCurrency(deal.value || 0)}</td>
                      <td className="text-right">
                        <span
                          className="ax-badge"
                          style={
                            deal.status === 'won'
                              ? { background: 'rgba(16,185,129,0.12)', color: '#34d399', borderColor: 'rgba(16,185,129,0.22)' }
                              : deal.status === 'open'
                              ? { background: 'rgba(99,102,241,0.12)', color: '#818cf8', borderColor: 'rgba(99,102,241,0.22)' }
                              : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)', borderColor: 'rgba(255,255,255,0.1)' }
                          }
                        >
                          {deal.status}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={3} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.35)' }}>No deals found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Activity ─────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-5"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.075)' }}
      >
        <h3 className="text-sm font-semibold text-white mb-4">Recent Activity</h3>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="h-9 w-9 rounded-xl ax-skeleton shrink-0" />
                <div className="flex-1 space-y-1.5 pt-1"><div className="h-3.5 w-2/3 ax-skeleton" /><div className="h-3 w-1/3 ax-skeleton" /></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {activities.length > 0 ? activities.map((activity) => (
              <div
                key={activity.id}
                className="flex gap-3 p-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.055)', transition: 'all 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)' }}
              >
                <div className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.12)' }}>
                  <Activity className="h-4 w-4" style={{ color: '#818cf8' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-white truncate">{activity.title}</p>
                  <p className="text-xs truncate mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
                    {activity.type.charAt(0).toUpperCase() + activity.type.slice(1)}
                    {activity.contact && ` • ${activity.contact.first_name} ${activity.contact.last_name}`}
                    {activity.deal && ` • ${activity.deal.title}`}
                  </p>
                </div>
                <div className="text-[11px] shrink-0" style={{ color: 'rgba(255,255,255,0.35)' }}>
                  {formatDate(activity.occurred_at)}
                </div>
              </div>
            )) : (
              <div className="col-span-2 py-8 text-center" style={{ color: 'rgba(255,255,255,0.35)' }}>No recent activity</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

'use client'

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard,
  Users,
  Building2,
  Target,
  DollarSign,
  CheckSquare,
  Activity,
  Bot,
  Settings,
  LogOut,
  Sparkles,
  Zap,
  BarChart3,
  Menu,
  X,
  Bell,
  Search,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { AiChatWidget } from '@/components/ai-chat-widget'

interface NavItem {
  name: string
  href: string
  icon: React.ComponentType<any>
}

const mainNavItems: NavItem[] = [
  { name: 'Dashboard',    href: '/dashboard',    icon: LayoutDashboard },
  { name: 'Analytics',   href: '/analytics',    icon: BarChart3 },
  { name: 'Contacts',    href: '/contacts',     icon: Users },
  { name: 'Companies',   href: '/companies',    icon: Building2 },
  { name: 'Leads',       href: '/leads',        icon: Target },
  { name: 'Deals',       href: '/deals',        icon: DollarSign },
  { name: 'Tasks',       href: '/tasks',        icon: CheckSquare },
  { name: 'Activities',  href: '/activities',   icon: Activity },
  { name: 'Automations', href: '/automations',  icon: Zap },
  { name: 'AI Assistant',href: '/ai-assistant', icon: Bot },
]

// ── All business logic UNCHANGED ──────────────────────────────────────────
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname  = usePathname()
  const router    = useRouter()
  const [user, setUser]                   = React.useState<any>(null)
  const [loading, setLoading]             = React.useState(true)
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false)
  const hasSetupWorkspace                 = React.useRef(false)

  React.useEffect(() => {
    const supabase = createClient()
    const getUser = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser()
        if (error || !user) { router.push('/login'); return }
        setUser(user)
      } catch (err: any) {
        console.error('Error fetching user:', err?.message || 'Unknown error')
        router.push('/login')
      } finally {
        setLoading(false)
      }
    }
    getUser()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setUser(null); router.push('/login')
      } else if (session?.user) {
        setUser(session.user)
      }
    })
    return () => { subscription.unsubscribe() }
  }, [router])

  React.useEffect(() => {
    if (user && !hasSetupWorkspace.current) {
      hasSetupWorkspace.current = true
      fetch('/api/user/setup-workspace').catch(err => {
        console.error('Silent workspace setup error:', err)
      })
    }
  }, [user])

  React.useEffect(() => { setIsSidebarOpen(false) }, [pathname])

  const handleLogout = async () => {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push('/login')
      router.refresh()
    } catch (err: any) {
      console.error('Error logging out:', err?.message || 'Unknown error')
    }
  }

  const getInitials = () => {
    if (!user) return 'U'
    const name = user.user_metadata?.full_name || user.email || ''
    if (!name) return 'U'
    return name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
  }
  const getUserName  = () => user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
  const getUserEmail = () => user?.email || ''

  const currentPageName = [...mainNavItems, { name: 'Settings', href: '/settings', icon: Settings }]
    .find(item => pathname === item.href || pathname.startsWith(item.href + '/'))?.name || 'AXIMIND'

  // ── Sidebar inner ─────────────────────────────────────────────────────
  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div
        className="h-14 px-4 flex items-center justify-between shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              boxShadow: '0 4px 14px rgba(99,102,241,0.45)',
            }}
          >
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold tracking-widest uppercase select-none">
            AXI<span className="ax-gradient-text">MIND</span>
          </span>
        </div>
        <button
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden h-7 w-7 rounded-lg flex items-center justify-center text-white/30 hover:text-white/70 hover:bg-white/08 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="text-[10px] font-semibold uppercase tracking-widest px-3 mb-3" style={{ color: 'rgba(255,255,255,0.22)' }}>
          Main Menu
        </p>
        {mainNavItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn('ax-nav-item', isActive && 'active')}
            >
              {isActive && (
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                  style={{ background: 'linear-gradient(180deg, #818cf8, #c084fc)' }}
                />
              )}
              <item.icon
                className="h-[15px] w-[15px] shrink-0"
                style={{ color: isActive ? '#818cf8' : 'rgba(255,255,255,0.35)' }}
              />
              <span className="flex-1">{item.name}</span>
              {isActive && <ChevronRight className="h-3 w-3 shrink-0" style={{ color: 'rgba(129,140,248,0.6)' }} />}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="p-3 space-y-2 shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        {/* Upgrade CTA */}
        <div
          className="relative overflow-hidden rounded-xl p-3.5"
          style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.18) 0%, rgba(139,92,246,0.12) 100%)',
            border: '1px solid rgba(99,102,241,0.22)',
          }}
        >
          <div
            className="absolute -top-4 -right-4 h-14 w-14 rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, #6366f1, transparent 70%)' }}
          />
          <div className="flex items-start gap-2.5">
            <div
              className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: 'rgba(99,102,241,0.25)' }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: '#818cf8' }} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">Upgrade Plan</p>
              <p className="text-[11px] leading-tight mt-0.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Unlock premium features
              </p>
            </div>
          </div>
          <button className="mt-2.5 text-[11px] font-semibold flex items-center gap-1 transition-colors" style={{ color: '#818cf8' }}>
            Learn more <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>

        {/* Settings link */}
        <Link
          href="/settings"
          className={cn('ax-nav-item', pathname === '/settings' && 'active')}
        >
          <Settings
            className="h-[15px] w-[15px] shrink-0"
            style={{ color: pathname === '/settings' ? '#818cf8' : 'rgba(255,255,255,0.35)' }}
          />
          <span className="flex-1">Settings</span>
        </Link>

        {/* Divider */}
        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '4px 4px' }} />

        {/* User profile */}
        {loading ? (
          <div className="flex items-center gap-3 px-2 py-2 animate-pulse">
            <div className="h-8 w-8 rounded-full ax-skeleton shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-20 ax-skeleton" />
              <div className="h-2.5 w-28 ax-skeleton" />
            </div>
          </div>
        ) : (
          <div
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div
              className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
              style={{
                background: 'linear-gradient(135deg, rgba(99,102,241,0.28), rgba(139,92,246,0.28))',
                border: '1px solid rgba(99,102,241,0.3)',
                color: '#818cf8',
              }}
            >
              {getInitials()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate leading-none">{getUserName()}</p>
              <p className="text-[10px] truncate leading-none mt-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
                {getUserEmail()}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer shrink-0"
              style={{ color: 'rgba(255,255,255,0.3)' }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.color = '#f87171'
                ;(e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.1)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.3)'
                ;(e.currentTarget as HTMLButtonElement).style.background = 'transparent'
              }}
              title="Logout"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </>
  )

  return (
    <div
      className="flex h-screen w-full overflow-hidden font-sans"
      style={{ background: 'linear-gradient(135deg, #0a0d3a 0%, #0f1560 45%, #1a2280 80%, #2c3eb8 100%)' }}
    >
      {/* ── Mobile header ───────────────────────────────────────────── */}
      <div
        className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 flex items-center justify-between px-4"
        style={{
          background: 'rgba(4, 6, 26, 0.92)',
          backdropFilter: 'blur(14px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="h-7 w-7 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 3px 10px rgba(99,102,241,0.4)' }}
          >
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-bold tracking-widest uppercase select-none">
            AXI<span className="ax-gradient-text">MIND</span>
          </span>
        </div>
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="h-9 w-9 rounded-xl flex items-center justify-center transition-colors"
          style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* ── Mobile overlay ─────────────────────────────────────────── */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ────────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 w-[220px] flex flex-col shrink-0 transition-transform duration-300 ease-out lg:translate-x-0',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        style={{
          background: 'linear-gradient(180deg, #040618 0%, #070a2c 55%, #0b1040 100%)',
          borderRight: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <SidebarContent />
      </aside>

      {/* ── Main area ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar (desktop only) */}
        <div
          className="hidden lg:flex items-center justify-between h-14 px-6 shrink-0"
          style={{
            background: 'rgba(8, 12, 48, 0.55)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(255,255,255,0.055)',
          }}
        >
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>
              AXIMIND
            </span>
            <ChevronRight className="h-3.5 w-3.5" style={{ color: 'rgba(255,255,255,0.2)' }} />
            <span className="text-[13px] font-semibold text-white">{currentPageName}</span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Search */}
            <div
              className="flex items-center gap-2 h-8 px-3 rounded-lg w-40 cursor-pointer"
              style={{ background: 'rgba(255,255,255,0.055)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'rgba(255,255,255,0.28)' }} />
              <span className="text-[12.5px] select-none" style={{ color: 'rgba(255,255,255,0.28)' }}>
                Search...
              </span>
            </div>

            {/* Bell */}
            <button
              className="relative h-8 w-8 rounded-lg flex items-center justify-center transition-all cursor-pointer"
              style={{ background: 'rgba(255,255,255,0.055)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <Bell className="h-4 w-4" style={{ color: 'rgba(255,255,255,0.45)' }} />
              <span
                className="absolute top-1 right-1 h-2 w-2 rounded-full"
                style={{ background: '#6366f1', border: '1.5px solid #0b1040' }}
              />
            </button>

            {/* User avatar */}
            {user && (
              <div
                className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer select-none"
                style={{
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.28), rgba(139,92,246,0.28))',
                  border: '1px solid rgba(99,102,241,0.3)',
                  color: '#818cf8',
                }}
              >
                {getInitials()}
              </div>
            )}
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto mt-14 lg:mt-0 px-4 py-5 lg:px-6 lg:py-6">
          {children}
        </main>
      </div>

      {/* AI Chat Widget - unchanged */}
      <AiChatWidget />
    </div>
  )
}

'use client'

import * as React from 'react'
import Link from 'next/link'
import {
  Bell, CheckSquare, DollarSign, Target, AtSign, Settings, X,
  CheckCheck, Clock
} from 'lucide-react'
import { useNotifications, type Notification } from '@/hooks/useNotifications'

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60)    return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60)    return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24)    return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7)     return `${d}d ago`
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function NotificationIcon({ type }: { type: Notification['type'] }) {
  const base = 'h-3.5 w-3.5 shrink-0'
  switch (type) {
    case 'task_due':          return <CheckSquare className={base} style={{ color: '#c084fc' }} />
    case 'deal_stage_change': return <DollarSign className={base} style={{ color: '#fbbf24' }} />
    case 'lead_assigned':     return <Target className={base} style={{ color: '#34d399' }} />
    case 'mention':           return <AtSign className={base} style={{ color: '#60a5fa' }} />
    default:                  return <Settings className={base} style={{ color: 'rgba(255,255,255,0.5)' }} />
  }
}

function iconBg(type: Notification['type']): string {
  switch (type) {
    case 'task_due':          return 'rgba(168,85,247,0.15)'
    case 'deal_stage_change': return 'rgba(245,158,11,0.15)'
    case 'lead_assigned':     return 'rgba(16,185,129,0.15)'
    case 'mention':           return 'rgba(59,130,246,0.15)'
    default:                  return 'rgba(255,255,255,0.07)'
  }
}

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, remove } = useNotifications()
  const [isOpen, setIsOpen] = React.useState(false)
  const dropdownRef = React.useRef<HTMLDivElement>(null)

  // Close on outside click
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Mark visible unread as read when dropdown opens
  const handleOpen = () => {
    const wasOpen = isOpen
    setIsOpen(!isOpen)
    if (!wasOpen && unreadCount > 0) {
      markAllAsRead()
    }
  }

  const displayedNotifications = notifications.slice(0, 10)

  return (
    <div ref={dropdownRef} className="relative">
      {/* Bell button */}
      <button
        id="notification-bell"
        onClick={handleOpen}
        className="relative h-8 w-8 rounded-lg flex items-center justify-center transition-all cursor-pointer"
        style={{
          background: isOpen ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.055)',
          border: `1px solid ${isOpen ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)'}`,
        }}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      >
        <Bell className="h-4 w-4" style={{ color: isOpen ? '#818cf8' : 'rgba(255,255,255,0.45)' }} />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white px-0.5"
            style={{ background: '#6366f1', border: '1.5px solid #0b1040' }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="absolute right-0 top-10 w-80 rounded-xl overflow-hidden z-50 shadow-2xl"
          style={{
            background: 'rgba(8,12,48,0.98)',
            border: '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
          >
            <span className="text-sm font-semibold text-white">Notifications</span>
            {notifications.some((n) => !n.is_read) && (
              <button
                onClick={markAllAsRead}
                className="flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer"
                style={{ color: '#818cf8' }}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto">
            {displayedNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Bell className="h-8 w-8 mb-2" style={{ color: 'rgba(255,255,255,0.1)' }} />
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>No notifications yet</p>
              </div>
            ) : (
              displayedNotifications.map((n) => {
                const content = (
                  <div
                    className="flex items-start gap-3 px-4 py-3 transition-all cursor-pointer relative"
                    style={{ background: n.is_read ? 'transparent' : 'rgba(99,102,241,0.06)' }}
                    onClick={() => !n.is_read && markAsRead(n.id)}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = n.is_read ? 'transparent' : 'rgba(99,102,241,0.06)' }}
                  >
                    {/* Unread dot */}
                    {!n.is_read && (
                      <span
                        className="absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full"
                        style={{ background: '#6366f1' }}
                      />
                    )}
                    <div
                      className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      style={{ background: iconBg(n.type) }}
                    >
                      <NotificationIcon type={n.type} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-semibold text-white leading-snug truncate">{n.title}</p>
                      <p className="text-[11.5px] mt-0.5 leading-snug" style={{ color: 'rgba(255,255,255,0.5)' }}>
                        {n.message}
                      </p>
                      <div className="flex items-center gap-1 mt-1.5" style={{ color: 'rgba(255,255,255,0.25)' }}>
                        <Clock className="h-3 w-3" />
                        <span className="text-[10px]">{relativeTime(n.created_at)}</span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); remove(n.id) }}
                      className="h-5 w-5 shrink-0 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ color: 'rgba(255,255,255,0.3)' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; (e.currentTarget as HTMLElement).style.color = '#f87171' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.3)' }}
                      aria-label="Dismiss"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )

                return n.link ? (
                  <Link key={n.id} href={n.link} onClick={() => { markAsRead(n.id); setIsOpen(false) }}>
                    {content}
                  </Link>
                ) : (
                  <div key={n.id}>{content}</div>
                )
              })
            )}
          </div>

          {/* Footer */}
          {displayedNotifications.length > 0 && (
            <div
              className="px-4 py-2 text-center"
              style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
            >
              <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.25)' }}>
                Showing {displayedNotifications.length} most recent
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

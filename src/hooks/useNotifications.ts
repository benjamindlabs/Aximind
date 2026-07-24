'use client'

import * as React from 'react'

export interface Notification {
  id: string
  workspace_id: string
  user_id: string
  type: 'task_due' | 'deal_stage_change' | 'lead_assigned' | 'mention' | 'system'
  title: string
  message: string
  link: string | null
  is_read: boolean
  created_at: string
}

interface UseNotificationsReturn {
  notifications: Notification[]
  unreadCount: number
  isLoading: boolean
  markAsRead: (notificationId: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  remove: (notificationId: string) => Promise<void>
  refresh: () => void
}

const POLL_INTERVAL_MS = 30_000 // 30 seconds

export function useNotifications(): UseNotificationsReturn {
  const [notifications, setNotifications] = React.useState<Notification[]>([])
  const [unreadCount, setUnreadCount]     = React.useState(0)
  const [isLoading, setIsLoading]         = React.useState(true)
  const intervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchNotifications = React.useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?limit=20')
      if (!res.ok) return
      const data = await res.json()
      setNotifications(data.notifications || [])
      setUnreadCount(data.unreadCount || 0)
    } catch (err) {
      // Fail silently — don't disrupt UX
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Initial fetch + polling
  React.useEffect(() => {
    fetchNotifications()
    intervalRef.current = setInterval(fetchNotifications, POLL_INTERVAL_MS)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchNotifications])

  const markAsRead = React.useCallback(async (notificationId: string) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
    )
    setUnreadCount((c) => Math.max(0, c - 1))

    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification_id: notificationId }),
      })
    } catch (err) {
      fetchNotifications() // revert on error
    }
  }, [fetchNotifications])

  const markAllAsRead = React.useCallback(async () => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    setUnreadCount(0)

    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mark_all: true }),
      })
    } catch (err) {
      fetchNotifications()
    }
  }, [fetchNotifications])

  const remove = React.useCallback(async (notificationId: string) => {
    const removed = notifications.find((n) => n.id === notificationId)
    // Optimistic update
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
    if (removed && !removed.is_read) setUnreadCount((c) => Math.max(0, c - 1))

    try {
      await fetch(`/api/notifications?id=${notificationId}`, { method: 'DELETE' })
    } catch (err) {
      fetchNotifications()
    }
  }, [notifications, fetchNotifications])

  return { notifications, unreadCount, isLoading, markAsRead, markAllAsRead, remove, refresh: fetchNotifications }
}

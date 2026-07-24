'use client'

import * as React from 'react'
import { hasPermission, type Permission, type Role } from '@/lib/auth/permissions'
import { createClient } from '@/lib/supabase/client'

// ── Cache ──────────────────────────────────────────────────────────────────
let cachedRole: Role | null = null
let rolePromise: Promise<Role | null> | null = null

async function fetchUserRole(): Promise<Role | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('user_id', user.id)
    .limit(1)
    .single()

  return (data?.role as Role) || null
}

// ── Hook: useUserRole ──────────────────────────────────────────────────────
/**
 * Returns the current user's role in their workspace.
 * Uses a module-level cache to avoid repeated DB calls on the same page.
 */
export function useUserRole(): { role: Role | null; loading: boolean } {
  const [role, setRole]       = React.useState<Role | null>(cachedRole)
  const [loading, setLoading] = React.useState(!cachedRole)

  React.useEffect(() => {
    if (cachedRole) { setRole(cachedRole); setLoading(false); return }

    if (!rolePromise) {
      rolePromise = fetchUserRole()
    }

    rolePromise.then(r => {
      cachedRole = r
      rolePromise = null
      setRole(r)
      setLoading(false)
    })
  }, [])

  return { role, loading }
}

// ── Hook: useCan ───────────────────────────────────────────────────────────
/**
 * Returns true if the current user has the given permission.
 *
 * @example
 *   const canDelete = useCan('delete_data')
 *   if (!canDelete) return null
 */
export function useCan(permission: Permission): boolean {
  const { role } = useUserRole()
  return hasPermission(role, permission)
}

/**
 * Returns an object with boolean flags for multiple permissions at once.
 *
 * @example
 *   const perms = usePermissions(['delete_data', 'manage_members'])
 *   if (!perms.manage_members) return null
 */
export function usePermissions(permissions: Permission[]): Record<Permission, boolean> {
  const { role } = useUserRole()
  return Object.fromEntries(
    permissions.map(p => [p, hasPermission(role, p)])
  ) as Record<Permission, boolean>
}

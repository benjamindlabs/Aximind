// ── Permission System ─────────────────────────────────────────────────────

export type Permission =
  | 'manage_workspace'
  | 'manage_members'
  | 'manage_integrations'
  | 'delete_data'
  | 'view_analytics'
  | 'manage_automations'
  | 'edit_data'
  | 'view_data'

export type Role = 'owner' | 'admin' | 'member' | 'viewer'

// ── Role → Permission mapping ──────────────────────────────────────────────
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    'manage_workspace',
    'manage_members',
    'manage_integrations',
    'delete_data',
    'view_analytics',
    'manage_automations',
    'edit_data',
    'view_data',
  ],
  admin: [
    'manage_workspace',
    'manage_members',
    'manage_integrations',
    'delete_data',
    'view_analytics',
    'manage_automations',
    'edit_data',
    'view_data',
  ],
  member: [
    'manage_integrations',
    'view_analytics',
    'manage_automations',
    'edit_data',
    'view_data',
  ],
  viewer: [
    'view_analytics',
    'view_data',
  ],
}

/**
 * Returns true if the given role has the specified permission.
 */
export function hasPermission(role: Role | string | null | undefined, permission: Permission): boolean {
  if (!role) return false
  const perms = ROLE_PERMISSIONS[role as Role]
  if (!perms) return false
  return perms.includes(permission)
}

/**
 * Returns all permissions for a given role.
 */
export function getPermissions(role: Role | string): Permission[] {
  return ROLE_PERMISSIONS[role as Role] || []
}

/**
 * Returns a human-readable label for a role.
 */
export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    owner:  'Owner',
    admin:  'Admin',
    member: 'Member',
    viewer: 'Viewer',
  }
  return labels[role] || role
}

/**
 * Returns the badge colour style for a role.
 */
export function getRoleBadgeStyle(role: string): React.CSSProperties {
  const styles: Record<string, React.CSSProperties> = {
    owner:  { background: 'rgba(99,102,241,0.14)',  color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' },
    admin:  { background: 'rgba(168,85,247,0.14)',  color: '#c084fc', border: '1px solid rgba(168,85,247,0.25)' },
    member: { background: 'rgba(59,130,246,0.14)',  color: '#60a5fa', border: '1px solid rgba(59,130,246,0.25)' },
    viewer: { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.09)' },
  }
  return styles[role] || styles.viewer
}

// Need React for CSSProperties type — import only for type usage
import type React from 'react'

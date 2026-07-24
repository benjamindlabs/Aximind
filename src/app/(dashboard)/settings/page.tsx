'use client'

import * as React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import {
  User, Building2, Users, CreditCard, Loader2, Upload,
  CheckCircle2, X, Plus, Trash2, Settings as SettingsIcon,
  XCircle, Key, Shield, Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getRoleBadgeStyle } from '@/lib/auth/permissions'

type Tab = 'profile' | 'workspace' | 'team' | 'billing'
type ToastProps = { type: 'success' | 'error'; message: string }

// ── Shared input style ────────────────────────────────────────────────────
const inputCls = 'w-full rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-all'
const inputStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.1)',
}
const inputFocusStyle: React.CSSProperties = {
  background: 'rgba(99,102,241,0.06)',
  border: '1px solid rgba(99,102,241,0.4)',
  boxShadow: '0 0 0 3px rgba(99,102,241,0.1)',
}

function SettingsInput({
  label, value, onChange, type = 'text', disabled = false, hint,
}: {
  label: string; value: string; onChange?: (v: string) => void
  type?: string; disabled?: boolean; hint?: string
}) {
  const [focused, setFocused] = React.useState(false)
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'rgba(255,255,255,0.45)' }}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange?.(e.target.value)}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={inputCls}
        style={disabled
          ? { ...inputStyle, color: 'rgba(255,255,255,0.3)', cursor: 'not-allowed' }
          : focused ? inputFocusStyle : inputStyle
        }
      />
      {hint && <p className="text-xs mt-1.5" style={{ color: 'rgba(255,255,255,0.32)' }}>{hint}</p>}
    </div>
  )
}

function SectionCard({ children, title, subtitle }: { children: React.ReactNode; title?: string; subtitle?: string }) {
  return (
    <div className="rounded-2xl p-6 space-y-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
      {(title || subtitle) && (
        <div className="mb-1">
          {title   && <h3 className="text-sm font-bold text-white">{title}</h3>}
          {subtitle && <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  )
}

function SaveButton({ onClick, loading, label = 'Save Changes', disabled = false, type = 'button' }: {
  onClick?: () => void; loading: boolean; label?: string; disabled?: boolean; type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={loading || disabled}
      className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl transition-all cursor-pointer disabled:opacity-40"
      style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 4px 14px rgba(99,102,241,0.3)' }}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {label}
    </button>
  )
}

function TabLoader() {
  return (
    <div className="h-64 flex items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin" style={{ color: '#818cf8' }} />
    </div>
  )
}

// ── Modal shell ───────────────────────────────────────────────────────────
function Modal({ onClose, title, children }: { onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}>
      <div className="rounded-2xl w-full max-w-md shadow-2xl p-6 ax-fade-up" style={{ background: 'rgba(10,14,58,0.98)', border: '1px solid rgba(255,255,255,0.1)' }}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-white">{title}</h3>
          <button onClick={onClose} className="h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer transition-all" style={{ color: 'rgba(255,255,255,0.45)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#fff'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.45)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// PROFILE TAB
// ────────────────────────────────────────────────────────────────────────────
function ProfileTab({ showToast }: { showToast: (t: 'success' | 'error', m: string) => void }) {
  const [loading, setLoading]   = React.useState(true)
  const [saving, setSaving]     = React.useState(false)
  const [profile, setProfile]   = React.useState<any>(null)
  const [isPasswordModalOpen, setIsPasswordModalOpen] = React.useState(false)
  const [passwordForm, setPasswordForm] = React.useState({ new: '', confirm: '' })
  const supabase = createClient()

  React.useEffect(() => {
    fetch('/api/user/profile')
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setProfile(d) })
      .catch(e => showToast('error', e.message))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/user/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast('success', 'Profile updated successfully')
    } catch (e: any) { showToast('error', e.message) }
    finally { setSaving(false) }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return
    const file = e.target.files[0]
    try {
      const fileExt = file.name.split('.').pop()
      const filePath = `${profile.id}-${Math.random()}.${fileExt}`
      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file)
      if (uploadError) { if (uploadError.message.includes('Bucket not found')) throw new Error('Please create the "avatars" bucket in Supabase storage first.'); throw uploadError }
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath)
      setProfile({ ...profile, avatar_url: publicUrl })
      showToast('success', 'Avatar uploaded. Remember to save changes.')
    } catch (e: any) { showToast('error', e.message) }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordForm.new !== passwordForm.confirm) return showToast('error', 'Passwords do not match')
    try {
      const { error } = await supabase.auth.updateUser({ password: passwordForm.new })
      if (error) throw error
      showToast('success', 'Password updated successfully')
      setIsPasswordModalOpen(false); setPasswordForm({ new: '', confirm: '' })
    } catch (e: any) { showToast('error', e.message) }
  }

  if (loading) return <TabLoader />

  return (
    <div className="space-y-5">
      <SectionCard title="Personal Information" subtitle="Manage your name and contact details.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <SettingsInput label="Full Name" value={profile?.full_name || ''} onChange={v => setProfile({ ...profile, full_name: v })} />
          </div>
          <div className="md:col-span-2">
            <SettingsInput label="Email Address" value={profile?.email || ''} disabled hint="Email cannot be changed here." />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Profile Picture" subtitle="Upload a photo to personalize your account.">
        <div className="flex items-center gap-5">
          <div className="relative h-20 w-20 rounded-2xl overflow-hidden group shrink-0 flex items-center justify-center text-2xl font-bold" style={{ background: 'rgba(99,102,241,0.15)', border: '2px solid rgba(99,102,241,0.3)', color: '#818cf8' }}>
            {profile?.avatar_url
              ? <Image src={profile.avatar_url} alt="Avatar" width={80} height={80} className="h-full w-full object-cover" />
              : profile?.full_name?.charAt(0) || <User className="h-8 w-8 opacity-60" />
            }
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: 'rgba(0,0,0,0.6)' }}>
              <Upload className="h-5 w-5 text-white" />
            </div>
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="absolute inset-0 opacity-0 cursor-pointer" title="Upload avatar" />
          </div>
          <div>
            <p className="text-sm font-medium text-white">Click to change avatar</p>
            <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.38)' }}>Square image recommended. Max 5MB.</p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Security" subtitle="Manage your login credentials.">
        <button
          onClick={() => setIsPasswordModalOpen(true)}
          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium rounded-xl transition-all cursor-pointer"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.7)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)' }}
        >
          <Key className="h-4 w-4" style={{ color: '#818cf8' }} />
          Change Password
        </button>
      </SectionCard>

      <div className="flex justify-end">
        <SaveButton onClick={handleSave} loading={saving} />
      </div>

      {isPasswordModalOpen && (
        <Modal title="Change Password" onClose={() => setIsPasswordModalOpen(false)}>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <SettingsInput label="New Password" value={passwordForm.new} onChange={v => setPasswordForm({ ...passwordForm, new: v })} type="password" />
            <SettingsInput label="Confirm Password" value={passwordForm.confirm} onChange={v => setPasswordForm({ ...passwordForm, confirm: v })} type="password" />
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setIsPasswordModalOpen(false)} className="ax-btn-ghost px-4 py-2 text-sm cursor-pointer rounded-xl">Cancel</button>
              <SaveButton type="submit" loading={false} label="Update Password" />
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// WORKSPACE TAB
// ────────────────────────────────────────────────────────────────────────────
function WorkspaceTab({ showToast }: { showToast: (t: 'success' | 'error', m: string) => void }) {
  const [loading, setLoading]     = React.useState(true)
  const [saving, setSaving]       = React.useState(false)
  const [workspace, setWorkspace] = React.useState<any>(null)

  React.useEffect(() => {
    fetch('/api/workspace/settings')
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setWorkspace(d) })
      .catch(e => showToast('error', e.message))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    if (workspace.userRole !== 'owner' && workspace.userRole !== 'admin') return showToast('error', 'Only owners or admins can update workspace settings')
    setSaving(true)
    try {
      const res = await fetch('/api/workspace/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(workspace) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast('success', 'Workspace updated successfully')
    } catch (e: any) { showToast('error', e.message) }
    finally { setSaving(false) }
  }

  if (loading) return <TabLoader />

  return (
    <div className="space-y-5">
      <SectionCard title="Workspace Details" subtitle="Update your company workspace information.">
        <SettingsInput label="Workspace Name" value={workspace?.name || ''} onChange={v => setWorkspace({ ...workspace, name: v })} />
        <div>
          <label className="block text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'rgba(255,255,255,0.45)' }}>Workspace URL</label>
          <div className="flex items-center rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
            <span className="px-4 py-2.5 text-sm shrink-0" style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.35)', borderRight: '1px solid rgba(255,255,255,0.08)' }}>
              aximind.com/
            </span>
            <input
              type="text"
              value={workspace?.slug || ''}
              onChange={e => setWorkspace({ ...workspace, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
              className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white focus:outline-none"
              style={{ color: 'rgba(255,255,255,0.85)' }}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Workspace Metadata">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'rgba(255,255,255,0.35)' }}>Workspace ID</p>
            <p className="text-xs font-mono truncate" style={{ color: 'rgba(255,255,255,0.55)' }}>{workspace?.id}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'rgba(255,255,255,0.35)' }}>Created</p>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>{workspace?.created_at ? new Date(workspace.created_at).toLocaleDateString() : '—'}</p>
          </div>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <SaveButton
          onClick={handleSave}
          loading={saving}
          disabled={workspace?.userRole !== 'owner' && workspace?.userRole !== 'admin'}
          label="Save Workspace"
        />
      </div>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// TEAM TAB
// ────────────────────────────────────────────────────────────────────────────
import { useUserRole } from '@/hooks/usePermissions'

function TeamTab({ showToast }: { showToast: (t: 'success' | 'error', m: string) => void }) {
  const [loading, setLoading]   = React.useState(true)
  const [members, setMembers]   = React.useState<any[]>([])
  const [isInviteModalOpen, setIsInviteModalOpen] = React.useState(false)
  const [inviteEmail, setInviteEmail] = React.useState('')
  const [inviteRole, setInviteRole]   = React.useState('member')
  const [inviting, setInviting]   = React.useState(false)

  const { role: currentUserRole } = useUserRole()
  const isAdmin = currentUserRole === 'admin' || currentUserRole === 'owner'
  const supabase = createClient()
  const [currentUserId, setCurrentUserId] = React.useState<string | null>(null)

  React.useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setCurrentUserId(user.id)
    })
  }, [])

  const fetchMembers = React.useCallback(async () => {
    try {
      const res = await fetch('/api/workspace/members')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setMembers(data)
    } catch (e: any) { showToast('error', e.message) }
    finally { setLoading(false) }
  }, [showToast])

  React.useEffect(() => { fetchMembers() }, [fetchMembers])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault(); setInviting(true)
    try {
      const res = await fetch('/api/workspace/members', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: inviteEmail, role: inviteRole }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast('success', 'Invitation sent successfully')
      setIsInviteModalOpen(false); setInviteEmail(''); fetchMembers()
    } catch (e: any) { showToast('error', e.message) }
    finally { setInviting(false) }
  }

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/workspace/members/${userId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: newRole }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast('success', 'Role updated'); fetchMembers()
    } catch (e: any) { showToast('error', e.message) }
  }

  const handleRemove = async (userId: string) => {
    if (!confirm('Remove this member from the workspace?')) return
    try {
      const res = await fetch(`/api/workspace/members/${userId}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast('success', 'Member removed'); fetchMembers()
    } catch (e: any) { showToast('error', e.message) }
  }

  const handleLeaveWorkspace = async () => {
    if (!currentUserId) return
    if (!confirm('Are you sure you want to leave this workspace?')) return
    try {
      const res = await fetch(`/api/workspace/members/${currentUserId}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      showToast('success', 'You have successfully left the workspace')
      window.location.href = '/login'
    } catch (e: any) { showToast('error', e.message) }
  }

  const getRoleStyle = (role: string): React.CSSProperties => getRoleBadgeStyle(role)

  if (loading) return <TabLoader />

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Team Members</h3>
          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>Manage who has access to this workspace.</p>
        </div>
        <div className="flex items-center gap-2">
          {!isAdmin && (
            <button
              onClick={handleLeaveWorkspace}
              className="px-4 py-2 text-sm font-semibold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/30 rounded-xl cursor-pointer transition-all"
            >
              Leave Workspace
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="ax-btn-primary px-4 py-2 text-sm flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" /> Invite Member
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              {['Member', 'Role', 'Joined', ''].map(h => (
                <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.35)' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr><td colSpan={4} className="px-5 py-8 text-center text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>No members yet.</td></tr>
            ) : members.map(member => (
              <tr
                key={member.id}
                className="group transition-all"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.02)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-8 w-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden"
                      style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}
                    >
                      {member.avatar_url ? <Image src={member.avatar_url} alt="" width={32} height={32} className="h-full w-full object-cover" /> : member.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{member.name}</p>
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.42)' }}>{member.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <select
                    value={member.role}
                    disabled={!isAdmin || member.id === currentUserId}
                    onChange={e => handleRoleChange(member.id, e.target.value)}
                    className="text-xs rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer font-semibold capitalize disabled:opacity-75 disabled:cursor-not-allowed"
                    style={getRoleStyle(member.role)}
                  >
                    <option value="owner">Owner</option>
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </td>
                <td className="px-5 py-3.5">
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.38)' }}>{new Date(member.created_at).toLocaleDateString()}</span>
                </td>
                <td className="px-5 py-3.5">
                  {isAdmin && member.id !== currentUserId && (
                    <button
                      onClick={() => handleRemove(member.id)}
                      className="h-7 w-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                      style={{ color: 'rgba(255,255,255,0.35)' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isInviteModalOpen && (
        <Modal title="Invite Team Member" onClose={() => setIsInviteModalOpen(false)}>
          <form onSubmit={handleInvite} className="space-y-4">
            <SettingsInput label="Email Address" value={inviteEmail} onChange={setInviteEmail} type="email" />
            <div>
              <label className="block text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'rgba(255,255,255,0.45)' }}>Role</label>
              <select
                value={inviteRole}
                onChange={e => setInviteRole(e.target.value)}
                className="w-full rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none cursor-pointer"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setIsInviteModalOpen(false)} className="ax-btn-ghost px-4 py-2 text-sm cursor-pointer rounded-xl">Cancel</button>
              <button
                type="submit"
                disabled={inviting}
                className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white rounded-xl cursor-pointer disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
              >
                {inviting && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Invite
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// BILLING TAB
// ────────────────────────────────────────────────────────────────────────────
function BillingTab() {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-bold text-white">Billing & Subscription</h3>
        <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>Manage your plan, usage, and payment methods.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Plan card */}
        <div className="rounded-2xl p-5 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.12), rgba(139,92,246,0.08))', border: '1px solid rgba(99,102,241,0.2)' }}>
          <div className="absolute top-4 right-4">
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest" style={{ background: 'rgba(99,102,241,0.18)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)' }}>Free Tier</span>
          </div>
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.15)' }}>
              <Zap className="h-5 w-5" style={{ color: '#818cf8' }} />
            </div>
            <h3 className="text-base font-bold text-white">Current Plan</h3>
          </div>
          <p className="text-sm mb-4" style={{ color: 'rgba(255,255,255,0.5)' }}>Free plan includes up to 5 team members and basic AI features.</p>
          <button
            className="w-full py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 4px 12px rgba(99,102,241,0.3)' }}
          >
            Upgrade to Pro
          </button>
        </div>

        {/* Usage card */}
        <div className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <h3 className="text-sm font-bold text-white mb-4">Usage This Month</h3>
          <div className="space-y-4">
            {[
              { label: 'AI Tokens', used: 45, total: 100, unit: 'k', color: '#818cf8', bg: 'rgba(99,102,241,0.3)' },
              { label: 'Team Members', used: 2, total: 5, unit: '', color: '#60a5fa', bg: 'rgba(59,130,246,0.3)' },
            ].map(item => (
              <div key={item.label}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span style={{ color: 'rgba(255,255,255,0.5)' }}>{item.label}</span>
                  <span className="font-semibold text-white">{item.used}{item.unit} / {item.total}{item.unit}</span>
                </div>
                <div className="h-1.5 w-full rounded-full" style={{ background: 'rgba(255,255,255,0.07)' }}>
                  <div className="h-full rounded-full" style={{ width: `${(item.used / item.total) * 100}%`, background: item.bg, boxShadow: `0 0 8px ${item.color}55` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payment method */}
      <div className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <h3 className="text-sm font-bold text-white mb-4">Payment Methods</h3>
        <div className="flex items-center gap-4 p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="h-10 w-14 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.07)' }}>
            <CreditCard className="h-5 w-5" style={{ color: 'rgba(255,255,255,0.35)' }} />
          </div>
          <div>
            <p className="text-sm font-medium text-white">No payment method added</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.38)' }}>Add a card to upgrade your plan.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ────────────────────────────────────────────────────────────────────────────
const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'profile',   label: 'Profile',       icon: User },
  { id: 'workspace', label: 'Workspace',     icon: Building2 },
  { id: 'team',      label: 'Team Members',  icon: Users },
  { id: 'billing',   label: 'Billing',       icon: CreditCard },
]

export default function SettingsPage() {
  const [activeTab, setActiveTab] = React.useState<Tab>('profile')
  const [toasts, setToasts]       = React.useState<(ToastProps & { id: string })[]>([])

  const showToast = React.useCallback((type: 'success' | 'error', message: string) => {
    const id = Math.random().toString(36).substring(7)
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }, [])

  return (
    <div className="max-w-[1100px] mx-auto pb-12 ax-fade-up">

      {/* Toast */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl min-w-[300px]"
            style={{
              background: toast.type === 'success' ? 'rgba(10,14,58,0.98)' : 'rgba(10,14,58,0.98)',
              border: `1px solid ${toast.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              backdropFilter: 'blur(16px)',
            }}
          >
            {toast.type === 'success'
              ? <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: '#34d399' }} />
              : <XCircle      className="h-4 w-4 shrink-0" style={{ color: '#f87171' }} />
            }
            <p className="text-sm font-medium text-white flex-1">{toast.message}</p>
          </div>
        ))}
      </div>

      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div
          className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.22)' }}
        >
          <SettingsIcon className="h-5 w-5" style={{ color: '#818cf8' }} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Settings</h1>
          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>Manage your account and workspace preferences.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-5">
        {/* Sidebar */}
        <nav className="w-full md:w-52 shrink-0 flex flex-row md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0">
          {TABS.map(tab => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer text-left shrink-0 whitespace-nowrap"
                style={active
                  ? { background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.12))', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }
                  : { color: 'rgba(255,255,255,0.52)', border: '1px solid transparent' }
                }
                onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)' }}
                onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {tab.label}
              </button>
            )
          })}
          <Link
            href="/settings/api-keys"
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all shrink-0 whitespace-nowrap"
            style={{ color: 'rgba(255,255,255,0.52)', border: '1px solid transparent' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
          >
            <Key className="h-4 w-4 shrink-0" />
            API Keys
          </Link>
          <Link
            href="/settings/integrations"
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all shrink-0 whitespace-nowrap"
            style={{ color: 'rgba(255,255,255,0.52)', border: '1px solid transparent' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
          >
            <Zap className="h-4 w-4 shrink-0" />
            Integrations
          </Link>
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0 min-h-[400px]">
          {activeTab === 'profile'   && <ProfileTab   showToast={showToast} />}
          {activeTab === 'workspace' && <WorkspaceTab showToast={showToast} />}
          {activeTab === 'team'      && <TeamTab      showToast={showToast} />}
          {activeTab === 'billing'   && <BillingTab />}
        </div>
      </div>
    </div>
  )
}

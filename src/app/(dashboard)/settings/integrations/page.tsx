'use client'

import * as React from 'react'
import {
  Plus, Trash2, CheckCircle2, XCircle, Loader2,
  TestTube, Zap, ExternalLink, AlertCircle, Globe
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface Integration {
  id: string
  type: string
  name: string
  is_active: boolean
  created_at: string
  config: { webhook_url?: string | null }
}

interface Toast { id: string; type: 'success' | 'error'; message: string }

function useToasts() {
  const [toasts, setToasts] = React.useState<Toast[]>([])
  const show = React.useCallback((type: 'success' | 'error', message: string) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(p => [...p, { id, type, message }])
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4500)
  }, [])
  return { toasts, show }
}

// Slack SVG icon (since lucide has no Slack icon in older versions)
const SlackIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
    <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zm2.521-10.123a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zm10.122 2.521a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zm-2.523 10.122a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"/>
  </svg>
)

export default function IntegrationsPage() {
  const { toasts, show: showToast } = useToasts()
  const [integrations, setIntegrations] = React.useState<Integration[]>([])
  const [loading, setLoading]           = React.useState(true)
  const [showForm, setShowForm]         = React.useState(false)
  const [formName, setFormName]         = React.useState('')
  const [formWebhook, setFormWebhook]   = React.useState('')
  const [isSaving, setIsSaving]         = React.useState(false)
  const [testingId, setTestingId]       = React.useState<string | null>(null)
  const [deletingId, setDeletingId]     = React.useState<string | null>(null)

  const fetchIntegrations = React.useCallback(async () => {
    try {
      const res = await fetch('/api/integrations')
      if (!res.ok) throw new Error((await res.json()).error)
      setIntegrations(await res.json())
    } catch (e: any) {
      showToast('error', e.message)
    } finally {
      setLoading(false)
    }
  }, [showToast])

  React.useEffect(() => { fetchIntegrations() }, [fetchIntegrations])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formWebhook.startsWith('https://hooks.slack.com/')) {
      showToast('error', 'Please enter a valid Slack webhook URL')
      return
    }
    setIsSaving(true)
    try {
      const res = await fetch('/api/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'slack', name: formName || 'Slack', config: { webhook_url: formWebhook } }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      showToast('success', 'Slack integration added')
      setShowForm(false); setFormName(''); setFormWebhook('')
      fetchIntegrations()
    } catch (e: any) { showToast('error', e.message) }
    finally { setIsSaving(false) }
  }

  const handleTest = async (id: string) => {
    setTestingId(id)
    try {
      const res = await fetch('/api/integrations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      showToast('success', '✅ Test message sent to Slack!')
    } catch (e: any) { showToast('error', e.message) }
    finally { setTestingId(null) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this integration?')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/integrations?id=${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error((await res.json()).error)
      showToast('success', 'Integration removed')
      fetchIntegrations()
    } catch (e: any) { showToast('error', e.message) }
    finally { setDeletingId(null) }
  }

  return (
    <div className="max-w-[900px] mx-auto pb-12 ax-fade-up">

      {/* Toasts */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl min-w-[300px]"
            style={{ background: 'rgba(10,14,58,0.98)', border: `1px solid ${t.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`, backdropFilter: 'blur(16px)' }}>
            {t.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" /> : <XCircle className="h-4 w-4 shrink-0 text-red-400" />}
            <p className="text-sm font-medium text-white flex-1">{t.message}</p>
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.22)' }}>
            <Zap className="h-5 w-5" style={{ color: '#818cf8' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Integrations</h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>
              Connect AXIMIND to external services like Slack.
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="ax-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add Integration
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="rounded-2xl p-6 mb-6 space-y-5"
          style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.22)' }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(74,144,226,0.2)', color: '#4a90e2' }}>
              <SlackIcon />
            </div>
            <h3 className="text-sm font-bold text-white">Add Slack Webhook</h3>
          </div>

          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Display Name
              </label>
              <input
                type="text"
                value={formName}
                onChange={e => setFormName(e.target.value)}
                placeholder="e.g. Sales Alerts"
                className="w-full rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Webhook URL *
              </label>
              <input
                type="url"
                required
                value={formWebhook}
                onChange={e => setFormWebhook(e.target.value)}
                placeholder="https://hooks.slack.com/services/T.../B.../..."
                className="w-full rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none font-mono"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}
              />
              <p className="text-xs mt-1.5 flex items-center gap-1.5" style={{ color: 'rgba(255,255,255,0.35)' }}>
                <Globe className="h-3 w-3" />
                Get this from your Slack workspace →
                <a href="https://api.slack.com/apps" target="_blank" rel="noopener noreferrer"
                  className="text-indigo-400 hover:underline flex items-center gap-0.5">
                  api.slack.com/apps <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </p>
            </div>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm cursor-pointer rounded-xl transition-all"
                style={{ color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.05)' }}>
                Cancel
              </button>
              <button type="submit" disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white rounded-xl cursor-pointer disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 4px 12px rgba(99,102,241,0.3)' }}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Save Integration
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Integration list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin" style={{ color: '#818cf8' }} />
        </div>
      ) : integrations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 rounded-2xl"
          style={{ border: '2px dashed rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.01)' }}>
          <div className="h-14 w-14 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.18)' }}>
            <Zap className="h-7 w-7" style={{ color: '#818cf8' }} />
          </div>
          <h3 className="text-base font-semibold text-white">No integrations yet</h3>
          <p className="text-sm mt-1.5 text-center max-w-sm" style={{ color: 'rgba(255,255,255,0.38)' }}>
            Connect Slack to receive real-time CRM notifications and automation alerts.
          </p>
          <button onClick={() => setShowForm(true)}
            className="mt-5 ax-btn-primary px-5 py-2.5 text-sm flex items-center gap-2 cursor-pointer">
            <Plus className="h-4 w-4" /> Add Slack Integration
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {integrations.map(integration => (
            <div key={integration.id}
              className="flex items-center justify-between gap-4 p-5 rounded-2xl transition-all"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'rgba(74,144,226,0.15)', color: '#4a90e2' }}>
                  <SlackIcon />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{integration.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.38)' }}>
                    {integration.config?.webhook_url || 'Webhook configured'} ·
                    Added {new Date(integration.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
                  style={integration.is_active
                    ? { background: 'rgba(16,185,129,0.14)', color: '#34d399', border: '1px solid rgba(16,185,129,0.22)' }
                    : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.1)' }
                  }>
                  {integration.is_active ? 'Active' : 'Inactive'}
                </span>

                <button
                  onClick={() => handleTest(integration.id)}
                  disabled={testingId === integration.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40 transition-all"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.6)' }}
                  title="Send a test message"
                >
                  {testingId === integration.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TestTube className="h-3.5 w-3.5" />}
                  Test
                </button>

                <button
                  onClick={() => handleDelete(integration.id)}
                  disabled={deletingId === integration.id}
                  className="h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer disabled:opacity-40 transition-all"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                >
                  {deletingId === integration.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

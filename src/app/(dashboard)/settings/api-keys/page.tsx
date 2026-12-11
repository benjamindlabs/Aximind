'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { trackEvent } from '@/lib/posthog'

interface ApiKey {
  id: string
  name: string
  key_prefix: string
  status: 'active' | 'revoked' | 'expired'
  last_used_at: string | null
  expires_at: string | null
  created_at: string
}

export default function ApiKeysPage() {
  const router = useRouter()
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null)
  const [showNewKey, setShowNewKey] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [origin, setOrigin] = useState('https://your-domain.com')

  // Load API keys on mount and capture current origin for connection snippets
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin)
    }
    fetchKeys()
  }, [])

  const fetchKeys = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/workspace/keys')
      const data = await response.json()
      
      if (response.ok) {
        setKeys(data.keys || [])
      } else {
        setError(data.error || 'Failed to load API keys')
      }
    } catch (error) {
      console.error('Error fetching keys:', error)
      setError('Failed to load API keys')
    } finally {
      setLoading(false)
    }
  }

  const generateKey = async () => {
    if (!newKeyName.trim()) {
      setError('Please enter a name for this key')
      return
    }

    setError('')
    setSuccess('')
    setGenerating(true)

    try {
      const response = await fetch('/api/workspace/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName.trim() })
      })

      const data = await response.json()

      if (response.ok) {
        setNewKeyValue(data.api_key)
        setShowNewKey(true)
        setNewKeyName('')
        setSuccess('✅ API key generated successfully!')
        
        // Refresh the list
        await fetchKeys()
        
        // Track in PostHog
        trackEvent('api_key_generated_ui', { 
          name: newKeyName.trim(),
          key_id: data.key_id
        })
      } else {
        setError(data.error || 'Failed to generate key')
      }
    } catch (error) {
      console.error('Error generating key:', error)
      setError('Failed to generate key')
    } finally {
      setGenerating(false)
    }
  }

  const revokeKey = async (keyId: string, keyName: string) => {
    if (!confirm(`Are you sure you want to revoke the API key "${keyName}"? This cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/workspace/keys?id=${keyId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(`✅ API key "${keyName}" revoked successfully`)
        await fetchKeys()
        
        trackEvent('api_key_revoked_ui', { 
          key_id: keyId,
          key_name: keyName
        })
      } else {
        setError(data.error || 'Failed to revoke key')
      }
    } catch (error) {
      console.error('Error revoking key:', error)
      setError('Failed to revoke key')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setSuccess('✅ Copied to clipboard!')
    setTimeout(() => setSuccess(''), 3000)
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      case 'revoked':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      case 'expired':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
    }
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">API Keys</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Create and manage API keys to connect external applications to AXIMIND.
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-sm text-green-800 dark:text-green-300">
          {success}
        </div>
      )}
      
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Generate New Key Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800 p-6 mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Generate New API Key
        </h2>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Name (e.g., 'My Website', 'Typeform')"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="flex-1 px-4 py-2.5 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={generating}
          />
          <button
            onClick={generateKey}
            disabled={generating || !newKeyName.trim()}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center gap-2 min-w-[140px]"
          >
            {generating ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Generating...
              </>
            ) : (
              'Generate Key'
            )}
          </button>
        </div>

        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          This key will have full access to the Lead Capture API. Keep it secure.
        </p>

        {/* Show newly generated key */}
        {showNewKey && newKeyValue && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300 mb-2 flex items-center gap-2">
              <span className="text-lg">⚠️</span>
              Copy this key now. It will not be shown again!
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <code className="flex-1 px-3 py-2 bg-white dark:bg-zinc-800 rounded border border-yellow-200 dark:border-yellow-800 font-mono text-sm break-all text-zinc-900 dark:text-zinc-100">
                {newKeyValue}
              </code>
              <button
                onClick={() => copyToClipboard(newKeyValue)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors duration-200 whitespace-nowrap"
              >
                📋 Copy
              </button>
            </div>
            <button
              onClick={() => {
                setShowNewKey(false)
                setNewKeyValue(null)
              }}
              className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
            >
              I've saved it securely ✓
            </button>
          </div>
        )}
      </div>

      {/* List of existing keys */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Your API Keys
            <span className="ml-2 text-sm font-normal text-zinc-500 dark:text-zinc-400">
              ({keys.length})
            </span>
          </h2>
          <button
            onClick={fetchKeys}
            className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
            disabled={loading}
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-zinc-500 dark:text-zinc-400">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent"></div>
            <p className="mt-4 text-sm">Loading your API keys...</p>
          </div>
        ) : keys.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-5xl mb-4">🔑</div>
            <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">No API keys yet</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Generate your first API key above to start integrating external applications.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {keys.map((key) => (
              <div key={key.id} className="px-6 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {key.name}
                      </span>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${getStatusColor(key.status)}`}>
                        {key.status}
                      </span>
                      {key.status === 'active' && (
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                          {key.key_prefix}...{key.id.slice(-6)}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <span>
                        Created: {formatDate(key.created_at)}
                      </span>
                      {key.last_used_at && (
                        <span>
                          Last used: {formatDate(key.last_used_at)}
                        </span>
                      )}
                      {key.expires_at && (
                        <span>
                          Expires: {formatDate(key.expires_at)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {key.status === 'active' && (
                      <>
                        <button
                          onClick={() => copyToClipboard(`${key.key_prefix}...`)}
                          className="px-3 py-1.5 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                          title="Copy key prefix (full key only shown once when generated)"
                        >
                          📋 Copy Prefix
                        </button>
                        <button
                          onClick={() => revokeKey(key.id, key.name)}
                          className="px-3 py-1.5 text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 border border-red-300 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        >
                          Revoke
                        </button>
                      </>
                    )}
                    {key.status === 'revoked' && (
                      <span className="text-xs text-zinc-400 dark:text-zinc-500 italic">
                        Revoked
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Usage Instructions */}
      <div className="mt-6 p-5 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-200">
            How to connect external apps
          </h3>
          <button
            type="button"
            onClick={() =>
              copyToClipboard(
                `curl -X POST ${origin}/api/public/leads \\\n  -H "Authorization: Bearer ${newKeyValue || 'YOUR_API_KEY'}" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "email": "contact@company.com",\n    "name": "Contact Name",\n    "company": "Company Name",\n    "source": "website_form"\n  }'`
              )
            }
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
          >
            Copy cURL Request
          </button>
        </div>
        <p className="text-sm text-blue-800 dark:text-blue-300">
          Send a <code className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/50 rounded font-mono text-xs">POST</code> request to{' '}
          <code className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/50 rounded font-mono text-xs">{origin}/api/public/leads</code>{' '}
          with your key in the <code className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/50 rounded font-mono text-xs">Authorization</code> or{' '}
          <code className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/50 rounded font-mono text-xs">x-api-key</code> header:
        </p>
        <pre className="p-3.5 bg-zinc-950 text-zinc-100 rounded-lg border border-blue-200/40 dark:border-blue-900/60 font-mono text-xs leading-relaxed overflow-x-auto">
          <code>{`curl -X POST ${origin}/api/public/leads \\
  -H "Authorization: Bearer ${newKeyValue || 'YOUR_API_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "contact@company.com",
    "name": "Contact Name",
    "company": "Company Name",
    "source": "website_form"
  }'`}</code>
        </pre>
      </div>
    </div>
  )
}

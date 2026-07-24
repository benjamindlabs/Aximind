import React, { useEffect, useState } from 'react'
import { X, Command } from 'lucide-react'

interface Props {
  isOpen: boolean
  onClose: () => void
}

const shortcuts = [
  { action: 'Search', keys: ['⌘', 'K'] },
  { action: 'New Item', keys: ['N'] },
  { action: 'Submit Form', keys: ['⌘', 'Enter'] },
  { action: 'Close Modal', keys: ['Esc'] },
  { action: 'Shortcuts Help', keys: ['⌘', '?'] },
]

const navigation = [
  { action: 'Dashboard', keys: ['⌘', 'Shift', 'D'] },
  { action: 'Contacts', keys: ['⌘', 'Shift', 'C'] },
  { action: 'Leads', keys: ['⌘', 'Shift', 'L'] },
  { action: 'Deals', keys: ['⌘', 'Shift', 'E'] },
  { action: 'Tasks', keys: ['⌘', 'Shift', 'T'] },
]

export function KeyboardShortcutsModal({ isOpen, onClose }: Props) {
  const [isMac, setIsMac] = useState(true)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsMac(navigator.platform.toUpperCase().indexOf('MAC') >= 0)
    }
  }, [])

  if (!isOpen) return null

  const formatKey = (key: string) => {
    if (key === '⌘' && !isMac) return 'Ctrl'
    return key
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-6"
        onClick={e => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute right-4 top-4 text-zinc-400 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <Command className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Keyboard Shortcuts</h2>
            <p className="text-sm text-zinc-400">Navigate and work faster</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">General</h3>
            <div className="space-y-2">
              {shortcuts.map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">{s.action}</span>
                  <div className="flex gap-1">
                    {s.keys.map((k, j) => (
                      <kbd key={j} className="px-2 py-1 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-300 font-medium">
                        {formatKey(k)}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Navigation</h3>
            <div className="space-y-2">
              {navigation.map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">{s.action}</span>
                  <div className="flex gap-1">
                    {s.keys.map((k, j) => (
                      <kbd key={j} className="px-2 py-1 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-300 font-medium">
                        {formatKey(k)}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import * as React from 'react'
import {
  Bot, Send, Plus, Trash2, Loader2, AlertCircle, X,
  Mic, MicOff, Volume2, VolumeX, Menu, Sparkles, MessageSquare,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { streamChat } from '@/lib/ai/stream'

interface Conversation {
  id: string; title: string; created_at: string; updated_at: string
}
interface Message {
  id: string; role: 'user' | 'assistant' | 'system_error'; content: string; created_at?: string
}
interface Toast {
  type: 'success' | 'error'; message: string
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi there! I am AXIMIND. I can help you manage contacts, analyze deals, and handle your CRM tasks. How can I help you today?',
  created_at: new Date().toISOString()
}

const SUGGESTIONS = [
  "How many open deals do I have?",
  "Show me my high priority leads",
  "What tasks are due today?",
  "Create a contact named John Smith",
  "Give me a pipeline summary"
]

export default function AIAssistantPage() {
  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [selectedId, setSelectedId]       = React.useState<string | null>(null)
  const [messages, setMessages]           = React.useState<Message[]>([WELCOME_MESSAGE])
  const [input, setInput]                 = React.useState('')
  const [isListLoading, setIsListLoading]       = React.useState(true)
  const [isMessagesLoading, setIsMessagesLoading] = React.useState(false)
  const [isResponding, setIsResponding]           = React.useState(false)
  const [user, setUser]                   = React.useState<any>(null)
  const [toast, setToast]                 = React.useState<Toast | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null)
  const [isDeleting, setIsDeleting]       = React.useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false)

  const [isListening, setIsListening] = React.useState(false)
  const [voiceEnabled, setVoiceEnabled] = React.useState(true)
  const [recognition, setRecognition]   = React.useState<any>(null)

  const [pendingConfirmation, setPendingConfirmation] = React.useState<{
    toolCallId: string; toolName: string; toolArgs: any
    userMessage: string; historySnapshot: { role: string; content: string }[]
    conversationId: string | null
  } | null>(null)

  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const textareaRef    = React.useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }

  React.useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t) }
  }, [toast])

  React.useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) { textarea.style.height = 'auto'; textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px` }
  }, [input])

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (SR) {
        const r = new SR(); r.continuous = false; r.interimResults = false; r.lang = 'en-US'
        setRecognition(r)
      }
    }
  }, [])

  React.useEffect(() => {
    return () => {
      if (recognition) recognition.abort()
      if (window.speechSynthesis) window.speechSynthesis.cancel()
    }
  }, [recognition])

  React.useEffect(() => {
    if (window.speechSynthesis && (input.length > 0 || isResponding)) window.speechSynthesis.cancel()
  }, [input, isResponding])

  React.useEffect(() => {
    let h: (() => void) | null = null
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.getVoices()
      h = () => window.speechSynthesis.getVoices()
      window.speechSynthesis.addEventListener('voiceschanged', h)
    }
    return () => { if (typeof window !== 'undefined' && window.speechSynthesis && h) window.speechSynthesis.removeEventListener('voiceschanged', h) }
  }, [])

  const speakResponse = React.useCallback((text: string) => {
    if (!voiceEnabled) return
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel()
    let cleanText = text
      .replace(/\*/g, '').replace(/_/g, '').replace(/\[(.*?)\]\((.*?)\)/g, '$1')
      .replace(/`(.*?)`/g, '$1').replace(/\n/g, ' ').replace(/#{1,6}\s/g, '')
      .replace(/\s+/g, ' ').replace(/[^\w\s\.,!?]/g, '').trim().slice(0, 300)
    if (cleanText.length < 3) return
    setTimeout(() => {
      const u = new SpeechSynthesisUtterance(cleanText); u.rate = 0.9; u.pitch = 1.0; u.lang = 'en-US'
      const voices = window.speechSynthesis.getVoices()
      const v = voices.find(v => v.lang === 'en-US' && v.name.includes('Google')) || voices.find(v => v.lang === 'en-US')
      if (v) u.voice = v
      u.onerror = (e: any) => { if (e.error === 'interrupted' || e.error === 'canceled') return; console.error('Speech error:', e.error) }
      window.speechSynthesis.speak(u)
    }, 50)
  }, [voiceEnabled])

  const startListening = React.useCallback(() => {
    if (!recognition) { alert('Speech recognition not supported. Try Chrome or Edge.'); return }
    setIsListening(true)
    recognition.onresult = (e: any) => { const t = e.results[0][0].transcript; setInput(t); setIsListening(false); setTimeout(() => handleSend(t), 100) }
    recognition.onerror = (e: any) => { console.error('Speech error:', e.error); setIsListening(false); if (e.error === 'not-allowed') alert('Allow microphone access.') }
    recognition.onend = () => setIsListening(false)
    recognition.start()
  }, [recognition])

  const handleSend = React.useCallback(async (messageText?: string) => {
    const textToSend = (messageText || input).trim()
    if (!textToSend || isResponding) return
    const userMsg: Message = { id: `user-${Date.now()}`, role: 'user', content: textToSend, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, userMsg]); setInput(''); setIsResponding(true); setPendingConfirmation(null)
    try {
      let activeConversationId = selectedId
      if (!activeConversationId) {
        const title = textToSend.substring(0, 30) + (textToSend.length > 30 ? '...' : '')
        const convRes = await fetch('/api/ai/conversations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) })
        if (!convRes.ok) throw new Error('Failed to create conversation')
        const newConv = await convRes.json(); activeConversationId = newConv.id; setSelectedId(newConv.id)
      }
      const history = messages.filter(m => m.role !== 'system_error' && m.id !== 'welcome').map(m => ({ role: m.role, content: m.content }))
      
      const assistantId = `assistant-${Date.now()}`
      const assistantMsg: Message = { id: assistantId, role: 'assistant', content: '', created_at: new Date().toISOString() }
      setMessages(prev => [...prev, assistantMsg])

      await streamChat(
        { message: textToSend, conversationId: activeConversationId, history },
        (chunk) => {
          setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: m.content + chunk } : m))
        },
        async (fullText) => {
          speakResponse(fullText || 'Done.')
          await fetchConversations()
        },
        (error) => {
          setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: error.message || 'An error occurred. Please try again.', role: 'system_error' } : m))
        },
        (data) => {
          setMessages(prev => prev.filter(m => m.id !== assistantId))
          const confirmMsg: Message = { id: `confirm-${Date.now()}`, role: 'assistant', content: data.message, created_at: new Date().toISOString() }
          setMessages(prev => [...prev, confirmMsg])
          setPendingConfirmation({
            toolCallId: data.toolCallId, toolName: data.toolName, toolArgs: data.toolArgs,
            userMessage: textToSend, historySnapshot: history, conversationId: activeConversationId,
          })
        }
      )
    } catch (err: any) {
      console.error('Send error:', err?.message || 'Unknown error')
      setMessages(prev => [...prev, { id: `err-${Date.now()}`, role: 'system_error', content: err.message || 'An error occurred. Please try again.', created_at: new Date().toISOString() }])
    } finally { setIsResponding(false) }
  }, [input, isResponding, selectedId, messages, speakResponse])

  const sendConfirmed = React.useCallback(async () => {
    if (!pendingConfirmation) return
    setIsResponding(true); setPendingConfirmation(null)
    const confirmUserMsg: Message = { id: `user-${Date.now()}`, role: 'user', content: 'Yes, confirm.', created_at: new Date().toISOString() }
    setMessages(prev => [...prev, confirmUserMsg])
    try {
      const assistantId = `assistant-${Date.now()}`
      const assistantMsg: Message = { id: assistantId, role: 'assistant', content: '', created_at: new Date().toISOString() }
      setMessages(prev => [...prev, assistantMsg])

      await streamChat(
        {
          message: pendingConfirmation.userMessage, history: pendingConfirmation.historySnapshot,
          conversationId: pendingConfirmation.conversationId, confirmed: true,
          confirmedToolCall: { toolCallId: pendingConfirmation.toolCallId, toolName: pendingConfirmation.toolName, toolArgs: pendingConfirmation.toolArgs },
        },
        (chunk) => {
          setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: m.content + chunk } : m))
        },
        (fullText) => {
          speakResponse(fullText || 'Done!')
        },
        (error) => {
          setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: 'Something went wrong. Please try again.', role: 'system_error' } : m))
        }
      )
    } catch (err: any) {
      setMessages(prev => [...prev, { id: `err-${Date.now()}`, role: 'system_error', content: 'Something went wrong. Please try again.', created_at: new Date().toISOString() }])
    } finally { setIsResponding(false) }
  }, [pendingConfirmation, speakResponse])

  const sendCancelled = React.useCallback(() => {
    setPendingConfirmation(null)
    const cancelMsg: Message = { id: `user-${Date.now()}`, role: 'user', content: 'No, cancel.', created_at: new Date().toISOString() }
    const replyMsg: Message = { id: `assistant-${Date.now()}`, role: 'assistant', content: "Understood, I've cancelled that action. Anything else I can help with?", created_at: new Date().toISOString() }
    setMessages(prev => [...prev, cancelMsg, replyMsg])
  }, [])

  const fetchConversations = React.useCallback(async () => {
    try {
      setIsListLoading(true)
      const res = await fetch('/api/ai/conversations')
      if (!res.ok) throw new Error('Failed to load conversations')
      const data = await res.json(); setConversations(data || [])
    } catch (err: any) { console.error(err) }
    finally { setIsListLoading(false) }
  }, [])

  React.useEffect(() => { fetchConversations() }, [fetchConversations])

  React.useEffect(() => {
    if (!selectedId) { setMessages([WELCOME_MESSAGE]); return }
    const fetchMessages = async () => {
      try {
        setIsMessagesLoading(true)
        const res = await fetch(`/api/ai/conversations/${selectedId}`)
        if (!res.ok) throw new Error('Failed to fetch messages')
        const data = await res.json()
        if (data && data.length > 0) {
          setMessages(data.map((m: any) => ({ id: m.id, role: m.role, content: m.content, created_at: m.created_at })))
        } else { setMessages([WELCOME_MESSAGE]) }
        setTimeout(scrollToBottom, 100)
      } catch (err: any) { console.error(err); setToast({ type: 'error', message: err.message }) }
      finally { setIsMessagesLoading(false) }
    }
    fetchMessages()
  }, [selectedId])

  React.useEffect(() => { if (messages.length > 0) scrollToBottom() }, [messages, isResponding])

  const handleDeleteConversation = async (id: string) => {
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/ai/conversations/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete')
      if (selectedId === id) { setSelectedId(null); setMessages([WELCOME_MESSAGE]) }
      setToast({ type: 'success', message: 'Conversation deleted' })
      await fetchConversations()
    } catch (err: any) { setToast({ type: 'error', message: err.message }) }
    finally { setIsDeleting(false); setDeleteConfirmId(null) }
  }

  const formatTimeAgo = (dateString: string) => {
    try {
      const diffMins = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000)
      if (diffMins < 1) return 'Just now'; if (diffMins < 60) return `${diffMins}m ago`
      if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`
      return `${Math.floor(diffMins / 1440)}d ago`
    } catch { return '' }
  }

  const getInitials = () => {
    if (!user) return 'U'
    const name = user.user_metadata?.full_name || user.email || ''
    return name.slice(0, 2).toUpperCase()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }
  const handleNewChat = () => { setSelectedId(null); setMessages([WELCOME_MESSAGE]); setIsSidebarOpen(false) }

  const showingWelcome = messages.length === 0 || (messages.length === 1 && messages[0].id === 'welcome' && !selectedId)

  return (
    <div
      className="flex -m-4 lg:-m-6 overflow-hidden"
      style={{ height: 'calc(100vh - 56px)' }}  // account for topbar
    >
      {/* ── Mobile overlay ──────────────────────────────────────────── */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }} onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed lg:relative inset-y-0 left-0 z-50 w-[240px] flex flex-col h-full transition-transform duration-300 ease-out lg:translate-x-0',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        style={{
          background: 'linear-gradient(180deg, #040618 0%, #070a2c 60%, #0b1040 100%)',
          borderRight: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        {/* Header */}
        <div className="p-3 shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <button
            onClick={handleNewChat}
            className="w-full ax-btn-primary py-2.5 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer rounded-xl"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </button>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {isListLoading ? (
            <div className="space-y-1.5 p-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="p-3 rounded-xl space-y-1.5">
                  <div className="h-3 w-3/4 ax-skeleton" />
                  <div className="h-2.5 w-1/4 ax-skeleton" />
                </div>
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-10 px-4">
              <MessageSquare className="h-6 w-6 mx-auto mb-2" style={{ color: 'rgba(255,255,255,0.2)' }} />
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>No conversations yet</p>
            </div>
          ) : (
            conversations.map(conv => {
              const isActive = selectedId === conv.id
              return (
                <div
                  key={conv.id}
                  onClick={() => { setSelectedId(conv.id); setIsSidebarOpen(false) }}
                  className="group relative flex flex-col p-3 rounded-xl cursor-pointer transition-all"
                  style={isActive
                    ? { background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.12))', border: '1px solid rgba(99,102,241,0.25)' }
                    : { border: '1px solid transparent' }
                  }
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)' }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                >
                  <div className="pr-6 text-[13px] font-medium truncate" style={{ color: isActive ? '#f1f5f9' : 'rgba(255,255,255,0.65)' }}>
                    {conv.title || 'New Conversation'}
                  </div>
                  <span className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.32)' }}>
                    {formatTimeAgo(conv.updated_at || conv.created_at)}
                  </span>
                  <button
                    onClick={e => { e.stopPropagation(); setDeleteConfirmId(conv.id) }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                    style={{ color: 'rgba(255,255,255,0.35)' }}
                    onMouseEnter={el => { (el.currentTarget as HTMLElement).style.color = '#f87171'; (el.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)' }}
                    onMouseLeave={el => { (el.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (el.currentTarget as HTMLElement).style.background = 'transparent' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })
          )}
        </div>
      </aside>

      {/* ── Main Chat ───────────────────────────────────────────────── */}
      <section className="flex-1 flex flex-col h-full min-w-0">
        {/* Chat header */}
        <div
          className="h-14 flex items-center justify-between px-4 sm:px-5 shrink-0"
          style={{ background: 'rgba(8,12,48,0.5)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.055)' }}
        >
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 4px 12px rgba(99,102,241,0.4)' }}
            >
              <Bot className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">AXIMIND AI</div>
              <div className="text-[11px] hidden sm:block" style={{ color: 'rgba(255,255,255,0.42)' }}>Ask anything about your CRM</div>
            </div>
          </div>
          <div
            className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
            style={{ background: 'rgba(16,185,129,0.12)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}
          >
            ● Online
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto">
          {isMessagesLoading ? (
            <div className="h-full flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: '#818cf8' }} />
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>Loading messages...</p>
              </div>
            </div>
          ) : showingWelcome ? (
            /* Welcome / empty state */
            <div className="max-w-2xl mx-auto px-5 py-12 h-full flex flex-col items-center justify-center text-center">
              <div
                className="h-16 w-16 rounded-2xl flex items-center justify-center mb-5 shadow-lg"
                style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(139,92,246,0.2))', border: '1px solid rgba(99,102,241,0.3)' }}
              >
                <Sparkles className="h-7 w-7" style={{ color: '#818cf8' }} />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">Hello! I am AXIMIND AI</h1>
              <p className="text-sm mb-8" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Ask me about contacts, leads, deals, tasks, or your pipeline
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-lg">
                {SUGGESTIONS.map(suggestion => (
                  <button
                    key={suggestion}
                    onClick={() => handleSend(suggestion)}
                    className="text-left p-3.5 rounded-xl transition-all cursor-pointer group"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.1)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.3)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)' }}
                  >
                    <p className="text-sm text-white">{suggestion}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Message thread */
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
              {messages.filter(m => m.role !== 'system_error').map(msg => {
                const isUser = msg.role === 'user'
                return (
                  <div key={msg.id} className={cn('flex gap-3', isUser ? 'justify-end' : 'justify-start')}>
                    {!isUser && (
                      <div
                        className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                      >
                        <Bot className="h-4 w-4 text-white" />
                      </div>
                    )}
                    <div
                      className="max-w-[80%] rounded-2xl px-4 py-3"
                      style={isUser
                        ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', borderBottomRightRadius: 6, boxShadow: '0 4px 14px rgba(99,102,241,0.25)' }
                        : { background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', borderTopLeftRadius: 6 }
                      }
                    >
                      {isUser ? (
                        <p className="text-sm text-white whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      ) : (
                        <div className="prose prose-invert prose-sm max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                        </div>
                      )}
                    </div>
                    {isUser && (
                      <div
                        className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold"
                        style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.35)', color: '#818cf8' }}
                      >
                        {getInitials()}
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Error messages */}
              {messages.filter(m => m.role === 'system_error').map(msg => (
                <div key={msg.id} className="flex justify-center">
                  <div
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs"
                    style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.22)', color: '#f87171' }}
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {msg.content}
                  </div>
                </div>
              ))}

              {/* Confirmation buttons */}
              {pendingConfirmation && !isResponding && (
                <div className="flex gap-3 justify-start pl-11">
                  <button
                    onClick={sendConfirmed}
                    className="px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all cursor-pointer"
                    style={{ background: 'linear-gradient(135deg,#22c55e,#16a34a)', boxShadow: '0 4px 12px rgba(34,197,94,0.3)' }}
                  >
                    ✓ Confirm
                  </button>
                  <button
                    onClick={sendCancelled}
                    className="px-5 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                    style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }}
                  >
                    ✕ Cancel
                  </button>
                </div>
              )}

              {/* Typing indicator */}
              {isResponding && (
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div
                    className="flex items-center gap-1.5 px-4 py-3 rounded-2xl"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', borderTopLeftRadius: 6 }}
                  >
                    {[0, 1, 2].map(i => (
                      <div
                        key={i}
                        className="h-2 w-2 rounded-full"
                        style={{
                          background: '#818cf8',
                          animation: `ax-pulse-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div
          className="p-4 shrink-0"
          style={{ background: 'rgba(8,12,48,0.5)', backdropFilter: 'blur(12px)', borderTop: '1px solid rgba(255,255,255,0.055)' }}
        >
          <div className="max-w-3xl mx-auto">
            <div
              className="flex gap-2 rounded-2xl transition-all"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}
              onFocusCapture={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.45)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)' }}
              onBlurCapture={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.09)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none' }}
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value.slice(0, 2000))}
                onKeyDown={handleKeyDown}
                placeholder="Ask AXIMIND anything..."
                className="flex-1 bg-transparent px-4 py-3.5 text-sm text-white placeholder:text-white/25 focus:outline-none resize-none max-h-32 min-h-[52px]"
                disabled={isResponding || isMessagesLoading}
                rows={1}
              />
              <div className="flex items-center gap-1.5 m-1.5 shrink-0">
                <button
                  onClick={startListening}
                  className="h-9 w-9 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                  style={isListening
                    ? { background: '#ef4444', color: '#fff' }
                    : { background: 'rgba(99,102,241,0.15)', color: '#818cf8' }
                  }
                  title="Voice Input"
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => setVoiceEnabled(!voiceEnabled)}
                  className="h-9 w-9 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.45)' }}
                  title={voiceEnabled ? 'Mute Voice Response' : 'Enable Voice Response'}
                >
                  {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isResponding || isMessagesLoading}
                  className="h-9 w-9 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', boxShadow: '0 2px 8px rgba(99,102,241,0.35)', opacity: !input.trim() || isResponding ? 0.4 : 1 }}
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex justify-between px-2 mt-2 text-[11px]" style={{ color: 'rgba(255,255,255,0.28)' }}>
              <span>Powered by Groq</span>
              <span>{input.length} / 2000</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Delete confirm modal ──────────────────────────────────────── */}
      {deleteConfirmId && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}>
          <div className="rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl" style={{ background: 'rgba(10,14,58,0.98)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.14)' }}>
                <AlertCircle className="h-4 w-4" style={{ color: '#f87171' }} />
              </div>
              <h3 className="text-base font-bold text-white">Delete Conversation</h3>
            </div>
            <p className="text-sm mb-5" style={{ color: 'rgba(255,255,255,0.5)' }}>This action cannot be undone. All messages will be permanently deleted.</p>
            <div className="flex justify-end gap-2.5">
              <button onClick={() => setDeleteConfirmId(null)} className="ax-btn-ghost px-4 py-2 text-sm cursor-pointer rounded-xl">Cancel</button>
              <button
                onClick={() => handleDeleteConversation(deleteConfirmId)}
                className="px-4 py-2 text-sm font-semibold text-white rounded-xl transition-all cursor-pointer"
                style={{ background: 'rgba(239,68,68,0.9)' }}
              >
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ──────────────────────────────────────────────────────── */}
      {toast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-3 rounded-xl z-50 shadow-2xl ax-toast-in"
          style={{
            background: 'rgba(10,14,58,0.98)',
            border: `1px solid ${toast.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
            backdropFilter: 'blur(16px)',
          }}
        >
          <div className="h-2 w-2 rounded-full" style={{ background: toast.type === 'success' ? '#34d399' : '#f87171' }} />
          <span className="text-sm font-medium text-white">{toast.message}</span>
          <button onClick={() => setToast(null)} className="text-white/40 hover:text-white/80 transition-colors cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
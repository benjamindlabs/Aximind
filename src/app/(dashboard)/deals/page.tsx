'use client'

import * as React from 'react'
import { Plus, LayoutGrid, List, Search, TrendingUp, DollarSign, Target, Award } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { KanbanBoard } from './kanban-board'
import { ListView } from './list-view'
import { DealFormModal } from './deal-form-modal'
import { DeleteConfirmation } from './delete-confirmation'
import { ToastProvider, useToast } from './toast'
import type { Deal, PipelineStage } from './types'
import { formatCurrency } from './utils'

type ViewMode = 'board' | 'list'

function MiniStat({ label, value, icon: Icon, accentColor, accentBg }: {
  label: string; value: string | number; icon: React.ComponentType<any>
  accentColor: string; accentBg: string
}) {
  return (
    <div
      className="flex items-center gap-3.5 p-4 rounded-xl"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
    >
      <div className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: accentBg }}>
        <Icon className="h-4 w-4" style={{ color: accentColor }} />
      </div>
      <div>
        <div className="text-lg font-bold text-white leading-none">{value}</div>
        <div className="text-xs mt-1 leading-none" style={{ color: 'rgba(255,255,255,0.42)' }}>{label}</div>
      </div>
    </div>
  )
}

function DealsContent() {
  const { showToast } = useToast()
  
  const [deals, setDeals] = React.useState<Deal[]>([])
  const [stages, setStages] = React.useState<PipelineStage[]>([])
  const [loading, setLoading] = React.useState(true)
  
  const [viewMode, setViewMode] = React.useState<ViewMode>('board')
  const [searchQuery, setSearchQuery] = React.useState('')
  
  const [isFormOpen, setIsFormOpen] = React.useState(false)
  const [formMode, setFormMode] = React.useState<'add' | 'edit'>('add')
  const [selectedDeal, setSelectedDeal] = React.useState<Deal | null>(null)
  
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false)
  const [dealToDelete, setDealToDelete] = React.useState<Deal | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const fetchDealsAndStages = React.useCallback(async () => {
    try {
      setLoading(true)
      const supabase = createClient()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        showToast('error', 'User not authenticated.')
        setLoading(false)
        return
      }

      let workspaceId: string | null = null
      const { data: membership } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', user.id)
        .limit(1)
        .single()

      if (membership?.workspace_id) {
        workspaceId = membership.workspace_id
      } else {
        showToast('error', 'No workspace found.')
        return
      }

      // 1. Fetch Pipelines (to find default)
      let currentPipelineId = null
      const { data: defaultPipeline } = await supabase
        .from('pipelines')
        .select('id')
        .eq('workspace_id', workspaceId)
        .eq('is_default', true)
        .limit(1)
        .single()
      
      if (defaultPipeline) {
        currentPipelineId = defaultPipeline.id
      } else {
        const { data: firstPipeline } = await supabase
          .from('pipelines')
          .select('id')
          .eq('workspace_id', workspaceId)
          .limit(1)
          .single()
        if (firstPipeline) currentPipelineId = firstPipeline.id
      }

      if (!currentPipelineId) {
        setLoading(false)
        return
      }

      // 2. Fetch Stages for this pipeline
      const { data: stageData } = await supabase
        .from('pipeline_stages')
        .select('*')
        .eq('pipeline_id', currentPipelineId)
        .order('position', { ascending: true })
      
      if (stageData) setStages(stageData)

      // 3. Fetch Deals for this pipeline with related company and contact
      const { data: dealData } = await supabase
        .from('deals')
        .select(`
          *,
          company:companies(name),
          contact:contacts(first_name, last_name, email)
        `)
        .eq('pipeline_id', currentPipelineId)
      
      if (dealData) setDeals(dealData as Deal[])

    } catch (error: any) {
      console.error('Error fetching deals:', error?.message || 'Unknown error')
      showToast('error', 'Failed to load deals.')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  React.useEffect(() => {
    fetchDealsAndStages()
  }, [fetchDealsAndStages])

  const handleDealMove = async (dealId: string, newStageId: string) => {
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('deals')
        .update({ stage_id: newStageId })
        .eq('id', dealId)

      if (error) throw error
      
      const { data: dealData } = await supabase
        .from('deals')
        .select(`*, company:companies(name), contact:contacts(first_name, last_name, email)`)
        .eq('id', dealId)
        .single()

      if (dealData) {
        setDeals(prev => prev.map(d => d.id === dealId ? (dealData as Deal) : d))
      }
      
    } catch (error: any) {
      console.error('Error moving deal:', error?.message || 'Unknown error')
      showToast('error', 'Failed to update deal stage.')
      fetchDealsAndStages()
    }
  }

  const handleDelete = async () => {
    if (!dealToDelete) return
    setIsDeleting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('deals')
        .delete()
        .eq('id', dealToDelete.id)

      if (error) throw error

      showToast('success', 'Deal deleted successfully.')
      fetchDealsAndStages()
    } catch (error: any) {
      console.error('Error deleting deal:', error?.message || 'Unknown error')
      showToast('error', 'Failed to delete deal.')
    } finally {
      setIsDeleting(false)
      setIsDeleteOpen(false)
      setDealToDelete(null)
    }
  }

  const filteredDeals = React.useMemo(() => {
    if (!searchQuery) return deals
    const lowerQ = searchQuery.toLowerCase()
    return deals.filter(d => 
      d.title.toLowerCase().includes(lowerQ) ||
      d.company?.name.toLowerCase().includes(lowerQ) ||
      d.contact?.first_name.toLowerCase().includes(lowerQ)
    )
  }, [deals, searchQuery])

  // Stats
  const totalValue = deals.reduce((sum, d) => sum + (d.value || 0), 0)
  const wonDeals = deals.filter(d => d.status === 'won')
  const wonValue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0)
  const winRate = deals.length > 0 ? Math.round((wonDeals.length / deals.length) * 100) : 0

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10 ax-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.22)' }}
          >
            <DollarSign className="h-5 w-5" style={{ color: '#818cf8' }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
              Deals
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(99,102,241,0.14)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }}
              >
                {filteredDeals.length}
              </span>
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.42)' }}>Manage your sales pipeline and track opportunities.</p>
          </div>
        </div>
        <button
          onClick={() => {
            setFormMode('add')
            setSelectedDeal(null)
            setIsFormOpen(true)
          }}
          className="ax-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Deal
        </button>
      </div>

      {/* Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniStat label="Total Deals" value={deals.length} icon={Target} accentColor="#60a5fa" accentBg="rgba(59,130,246,0.14)" />
        <MiniStat label="Pipeline Value" value={formatCurrency(totalValue)} icon={DollarSign} accentColor="#818cf8" accentBg="rgba(99,102,241,0.14)" />
        <MiniStat label="Won Revenue" value={formatCurrency(wonValue)} icon={Award} accentColor="#34d399" accentBg="rgba(16,185,129,0.14)" />
        <MiniStat label="Win Rate" value={`${winRate}%`} icon={TrendingUp} accentColor="#fbbf24" accentBg="rgba(245,158,11,0.14)" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'rgba(255,255,255,0.25)' }} />
          <input
            placeholder="Search deals..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="ax-input h-9 pl-9 pr-4 text-sm"
          />
        </div>
        
        <div className="flex items-center p-1 rounded-xl self-start sm:self-auto shrink-0" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            onClick={() => setViewMode('board')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            style={viewMode === 'board'
              ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', boxShadow: '0 2px 8px rgba(99,102,241,0.35)' }
              : { color: 'rgba(255,255,255,0.45)' }
            }
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            style={viewMode === 'list'
              ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', boxShadow: '0 2px 8px rgba(99,102,241,0.35)' }
              : { color: 'rgba(255,255,255,0.45)' }
            }
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0">
        {loading ? (
          <div className="h-64 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin" style={{ color: '#818cf8' }} />
              <p className="text-sm font-medium animate-pulse" style={{ color: 'rgba(255,255,255,0.4)' }}>Loading deals...</p>
            </div>
          </div>
        ) : viewMode === 'board' ? (
          <KanbanBoard 
            stages={stages} 
            deals={filteredDeals} 
            onDealMove={handleDealMove}
            onEdit={(deal) => {
              setSelectedDeal(deal)
              setFormMode('edit')
              setIsFormOpen(true)
            }}
            onDelete={(deal) => {
              setDealToDelete(deal)
              setIsDeleteOpen(true)
            }}
          />
        ) : (
          <ListView 
            stages={stages} 
            deals={filteredDeals}
            onEdit={(deal) => {
              setSelectedDeal(deal)
              setFormMode('edit')
              setIsFormOpen(true)
            }}
            onDelete={(deal) => {
              setDealToDelete(deal)
              setIsDeleteOpen(true)
            }}
          />
        )}
      </div>

      {/* Modals */}
      {isFormOpen && (
        <DealFormModal
          mode={formMode}
          deal={selectedDeal}
          onClose={() => setIsFormOpen(false)}
          onSuccess={() => {
            setIsFormOpen(false)
            fetchDealsAndStages()
            showToast('success', formMode === 'add' ? 'Deal added successfully.' : 'Deal updated successfully.')
          }}
        />
      )}

      <DeleteConfirmation
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        itemName={dealToDelete?.title}
      />
    </div>
  )
}

const Loader2 = ({ className, style }: { className?: string, style?: React.CSSProperties }) => (
  <svg className={cn("animate-spin", className)} style={style} viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
)

export default function DealsPage() {
  return (
    <ToastProvider>
      <DealsContent />
    </ToastProvider>
  )
}

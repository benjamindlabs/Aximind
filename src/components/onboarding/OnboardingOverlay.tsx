import React, { useEffect, useState } from 'react'
import { OnboardingStep } from '@/lib/onboarding/steps'
import { Check, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  step: OnboardingStep
  stepIndex: number
  totalSteps: number
  onNext: () => void
  onSkip: () => void
}

export function OnboardingOverlay({ step, stepIndex, totalSteps, onNext, onSkip }: Props) {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null)

  useEffect(() => {
    if (!step.target) {
      setTargetRect(null)
      return
    }

    const updateRect = () => {
      const el = document.querySelector(step.target!)
      if (el) {
        setTargetRect(el.getBoundingClientRect())
        // Scroll into view if needed
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      } else {
        setTargetRect(null)
      }
    }

    // Try finding it initially and after a short delay for rendering
    updateRect()
    const t1 = setTimeout(updateRect, 500)
    const t2 = setTimeout(updateRect, 1000)

    window.addEventListener('resize', updateRect)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      window.removeEventListener('resize', updateRect)
    }
  }, [step])

  const isLast = stepIndex === totalSteps - 1

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none">
      {/* Background Dimming */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px] pointer-events-auto transition-all duration-500"
        style={targetRect ? {
          clipPath: `polygon(
            0% 0%, 0% 100%, 
            ${targetRect.left - 8}px 100%, 
            ${targetRect.left - 8}px ${targetRect.top - 8}px, 
            ${targetRect.right + 8}px ${targetRect.top - 8}px, 
            ${targetRect.right + 8}px ${targetRect.bottom + 8}px, 
            ${targetRect.left - 8}px ${targetRect.bottom + 8}px, 
            ${targetRect.left - 8}px 100%, 
            100% 100%, 100% 0%
          )`
        } : {}}
      />

      {/* Target Highlight Ring */}
      {targetRect && (
        <div 
          className="absolute rounded-xl border-2 border-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.5)] transition-all duration-500"
          style={{
            top: targetRect.top - 8,
            left: targetRect.left - 8,
            width: targetRect.width + 16,
            height: targetRect.height + 16,
          }}
        />
      )}

      {/* Tooltip Dialog */}
      <div 
        className={cn(
          "absolute bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-5 w-80 pointer-events-auto transition-all duration-500",
          !targetRect && "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        )}
        style={targetRect ? {
          top: step.placement === 'bottom' ? targetRect.bottom + 20 :
               step.placement === 'top' ? targetRect.top - 20 :
               targetRect.top,
          left: step.placement === 'right' ? targetRect.right + 20 :
                step.placement === 'left' ? targetRect.left - 340 :
                targetRect.left,
          transform: step.placement === 'top' ? 'translateY(-100%)' : 'none'
        } : {}}
      >
        <button 
          onClick={onSkip}
          className="absolute top-3 right-3 text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-base font-bold text-white mb-2">{step.title}</h3>
        <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
          {step.description}
        </p>

        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div 
                key={i} 
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === stepIndex ? "w-4 bg-indigo-500" : "w-1.5 bg-zinc-800"
                )}
              />
            ))}
          </div>

          <button
            onClick={onNext}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {isLast ? (
              <>Finish <Check className="h-4 w-4" /></>
            ) : (
              <>Next <ChevronRight className="h-4 w-4" /></>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

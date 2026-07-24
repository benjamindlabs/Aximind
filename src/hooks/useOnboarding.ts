import { useState, useEffect, useCallback } from 'react'
import { ONBOARDING_STEPS } from '@/lib/onboarding/steps'

export function useOnboarding() {
  const [isOnboarding, setIsOnboarding] = useState(false)
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/onboarding')
      if (res.ok) {
        const data = await res.json()
        setCompletedSteps(data.completed_steps || [])
      }
    } catch (err) {
      console.error('Failed to fetch onboarding status', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  useEffect(() => {
    if (!loading && completedSteps.length < ONBOARDING_STEPS.length) {
      setIsOnboarding(true)
      // Find the first uncompleted step
      const nextIndex = ONBOARDING_STEPS.findIndex(s => !completedSteps.includes(s.id))
      setCurrentStepIndex(nextIndex >= 0 ? nextIndex : 0)
    } else if (!loading) {
      setIsOnboarding(false)
    }
  }, [loading, completedSteps])

  const markStepComplete = async (stepId: string) => {
    try {
      await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: stepId })
      })
      setCompletedSteps(prev => [...prev, stepId])
    } catch (err) {
      console.error('Failed to mark step as complete', err)
    }
  }

  const nextStep = async () => {
    const currentStep = ONBOARDING_STEPS[currentStepIndex]
    await markStepComplete(currentStep.id)
    
    if (currentStepIndex < ONBOARDING_STEPS.length - 1) {
      setCurrentStepIndex(prev => prev + 1)
    } else {
      setIsOnboarding(false)
    }
  }

  const skipOnboarding = async () => {
    setIsOnboarding(false)
    // Mark all steps complete
    for (const step of ONBOARDING_STEPS) {
      if (!completedSteps.includes(step.id)) {
        await markStepComplete(step.id)
      }
    }
  }

  return {
    isOnboarding,
    currentStep: ONBOARDING_STEPS[currentStepIndex],
    currentStepIndex,
    totalSteps: ONBOARDING_STEPS.length,
    nextStep,
    skipOnboarding,
    loading
  }
}

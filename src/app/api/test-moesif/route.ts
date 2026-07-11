import { NextRequest, NextResponse } from 'next/server'
import { withMoesif } from '@/lib/with-moesif'
import { trackEvent } from '@/lib/posthog'

export async function GET(req: NextRequest) {
  return withMoesif(req, async (request: NextRequest) => {
    // Track in PostHog too
    trackEvent('moesif_test_called', { 
      timestamp: new Date().toISOString()
    })

    return NextResponse.json({ 
      success: true, 
      message: 'Moesif is working! Check your Moesif dashboard.',
      timestamp: new Date().toISOString()
    })
  })
}

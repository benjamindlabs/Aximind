import moesif from 'moesif-nodejs'
import { NextRequest, NextResponse } from 'next/server'

// Initialize Moesif once and reuse it
let moesifInstance: any = null

export function getMoesif() {
  if (!moesifInstance) {
    const appId = process.env.MOESIF_APPLICATION_ID
    if (!appId) {
      console.warn('Moesif Application ID missing - API monitoring disabled')
      return null
    }

    moesifInstance = moesif({
      applicationId: appId,
      logBody: true,
      captureErrors: true,
      isNextJsAppRouter: true, // Tell Moesif we are running in Next.js App Router
      debug: process.env.NODE_ENV === 'development',
      skip: (req: any) => {
        // Skip health checks and Next.js internal routes
        const url = req.url || req.headers?.get('url') || ''
        return url.includes('/api/health') || 
               url.includes('/_next/') || 
               url.includes('/favicon.ico') ||
               url.includes('/api/test-moesif') // Skip our test endpoint to avoid noise
      },
      identifyUser: (req: any) => {
        // req is NextRequest in Next.js App Router
        return req.headers?.get('x-user-id') || undefined
      },
      identifyCompany: (req: any) => {
        return req.headers?.get('x-company-id') || undefined
      }
    } as any)

    // Start capturing outgoing calls (e.g., to AI providers)
    moesifInstance.startCaptureOutgoing()
    console.log('✅ Moesif initialized')
  }
  return moesifInstance
}

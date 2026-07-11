import { NextRequest, NextResponse } from 'next/server'
import { getMoesif } from './moesif'

export async function withMoesif(
  req: NextRequest,
  handler: (req: NextRequest, context?: any) => Promise<NextResponse>,
  context?: any
): Promise<NextResponse> {
  try {
    return handler(req, context)
  } catch (error) {
    console.error('Moesif wrapper error:', error)
    return handler(req, context)
  }
}

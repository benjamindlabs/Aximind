import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import crypto from 'crypto'
import { trackEvent } from '@/lib/posthog'
import { checkRateLimit } from '@/lib/rate-limit'

// Validation schema for incoming lead data
const leadSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().optional(),
  company: z.string().optional(),
  phone: z.string().optional(),
  source: z.enum(['website_form', 'landing_page', 'webhook', 'api']).default('api'),
  source_url: z.string().url('Invalid source URL').optional(),
  custom_fields: z.record(z.string(), z.any()).optional(),
  consent: z.object({
    marketing: z.boolean().default(false),
    terms: z.boolean().default(false),
  }).optional(),
})

// Initialize Supabase admin client
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

export async function POST(request: NextRequest) {
    try {
      // 1. Validate API key from Authorization header or x-api-key header
      const authHeader = request.headers.get('Authorization')
      const apiKey = authHeader?.replace('Bearer ', '') || request.headers.get('x-api-key')

      if (!apiKey) {
        return NextResponse.json(
          { error: 'API key required. Provide via Authorization: Bearer <key> or x-api-key header' },
          { status: 401 }
        )
      }

      // Hash the provided key for comparison
      const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex')

      // Check if key exists and is active in the database
      const { data: validKey, error: keyError } = await supabaseAdmin
        .from('api_keys')
        .select('id, workspace_id, name, status')
        .eq('key_hash', keyHash)
        .eq('status', 'active')
        .single()

      if (keyError || !validKey) {
        console.error('Invalid API key:', keyError?.message || 'Key not found')
        return NextResponse.json(
          { error: 'Invalid or revoked API key' },
          { status: 401 }
        )
      }

      // 2. Rate limit — 60 requests per minute per API key
      const rl = await checkRateLimit(`key:${keyHash}`)
      if (!rl.allowed) {
        return NextResponse.json(
          { error: 'Rate limit exceeded. Maximum 60 requests per minute.' },
          {
            status: 429,
            headers: {
              'X-RateLimit-Limit': String(rl.limit),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': String(Math.ceil(rl.reset / 1000)),
              'Retry-After': String(Math.ceil((rl.reset - Date.now()) / 1000)),
            },
          }
        )
      }

      // Update last_used_at timestamp (async, don't wait for it)
      ;(async () => {
        try {
          const { error: updateKeyError } = await supabaseAdmin
            .from('api_keys')
            .update({ last_used_at: new Date().toISOString() })
            .eq('id', validKey.id)
          if (updateKeyError) {
            console.error('Failed to update last_used_at error:', updateKeyError)
          } else {
            console.log(`✅ Updated last_used_at for key: ${validKey.name}`)
          }
        } catch (err) {
          console.error('Failed to update last_used_at:', err)
        }
      })()

      // 2. Parse and validate body
      const body = await request.json()
      const validation = leadSchema.safeParse(body)
      
      if (!validation.success) {
        return NextResponse.json(
          { 
            error: 'Validation failed',
            details: validation.error.issues
          },
          { status: 400 }
        )
      }

      const data = validation.data

      // 3. Check if lead already exists by email
      const { data: existing } = await supabaseAdmin
        .from('leads')
        .select('id, email, status, name')
        .eq('email', data.email)
        .maybeSingle()

      // 4. Insert or update lead
      let lead
      if (existing) {
        // Update existing lead
        const { data: updated, error: updateError } = await supabaseAdmin
          .from('leads')
          .update({
            name: data.name || undefined,
            company: data.company || undefined,
            phone: data.phone || undefined,
            source: data.source,
            source_url: data.source_url || undefined,
            custom_fields: data.custom_fields || {},
            marketing_consent: data.consent?.marketing || false,
            terms_consent: data.consent?.terms || false,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)
          .select()
          .single()

        if (updateError) throw updateError
        lead = updated
      } else {
        // Create new lead
        const { data: created, error: insertError } = await supabaseAdmin
          .from('leads')
          .insert({
            email: data.email,
            name: data.name || null,
            company: data.company || null,
            phone: data.phone || null,
            source: data.source,
            source_url: data.source_url || null,
            custom_fields: data.custom_fields || {},
            marketing_consent: data.consent?.marketing || false,
            terms_consent: data.consent?.terms || false,
            status: 'new',
            ip_address: request.headers.get('x-forwarded-for') || (request as any).ip || undefined,
            user_agent: request.headers.get('user-agent') || undefined,
            referrer: request.headers.get('referer') || undefined,
          })
          .select()
          .single()

        if (insertError) throw insertError
        lead = created
      }

      // 5. Track in PostHog with API key info
      trackEvent('lead_captured', {
        lead_id: lead.id,
        email: lead.email,
        source: data.source,
        is_new: !existing,
        company: data.company,
        api_key_name: validKey.name,
        api_key_id: validKey.id,
        workspace_id: validKey.workspace_id
      })

      // 6. Return success response
      return NextResponse.json({
        success: true,
        lead: {
          id: lead.id,
          email: lead.email,
          status: lead.status,
          is_new: !existing,
          created_at: lead.created_at,
        },
        message: existing 
          ? 'Lead updated successfully' 
          : 'Lead captured successfully',
      }, {
        status: existing ? 200 : 201,
        headers: {
          'X-RateLimit-Limit': String(rl.limit),
          'X-RateLimit-Remaining': String(rl.remaining),
          'X-RateLimit-Reset': String(Math.ceil(rl.reset / 1000)),
        },
      })

    } catch (error: any) {
      console.error('Lead capture error:', error)
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : (error && typeof error === 'object' && 'message' in error)
          ? String(error.message)
          : String(error)

      trackEvent('lead_capture_error', {
        error: errorMessage,
      })

      return NextResponse.json(
        { 
          error: 'Internal server error',
          message: errorMessage,
          details: error && typeof error === 'object' ? error : undefined
        },
        { status: 500 }
      )
    }
}

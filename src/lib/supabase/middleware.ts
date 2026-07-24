import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Routes that are always publicly accessible (no auth required)
const PUBLIC_ROUTES = ['/', '/login', '/signup', '/auth/callback']

// API routes that are exempt from auth
const PUBLIC_API_PREFIXES = ['/api/public']

// Routes that require authentication — all app pages
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/settings',
  '/analytics',
  '/contacts',
  '/companies',
  '/leads',
  '/deals',
  '/tasks',
  '/activities',
  '/automations',
  '/ai-assistant',
]

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request,
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    )
                    supabaseResponse = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    let user = null
    try {
        const { data } = await supabase.auth.getUser()
        user = data.user
    } catch (error: any) {
        console.error('Middleware: Failed to get user session:', error?.message || 'Unknown error')
    }

    const { pathname } = request.nextUrl

    // 1. Always allow public top-level routes (/, /login, /signup)
    if (PUBLIC_ROUTES.includes(pathname)) {
        return supabaseResponse
    }

    // 2. Always allow public API routes (/api/public/*)
    if (PUBLIC_API_PREFIXES.some(prefix => pathname.startsWith(prefix))) {
        return supabaseResponse
    }
    // 3. Unauthenticated users: block protected pages and private API routes
    if (!user) {
        // Private API routes → 401
        if (pathname.startsWith('/api/')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Protected pages → redirect to /login
        if (PROTECTED_PREFIXES.some(prefix => pathname.startsWith(prefix))) {
            const url = request.nextUrl.clone()
            url.pathname = '/login'
            return NextResponse.redirect(url)
        }
    } else {
        // 4. Role-based route protection for authenticated users
        if (pathname.startsWith('/settings') || pathname.startsWith('/import-export')) {
            const { data: membership } = await supabase
                .from('workspace_members')
                .select('role')
                .eq('user_id', user.id)
                .limit(1)
                .single()

            const role = membership?.role

            if (pathname.startsWith('/settings')) {
                if (role !== 'admin' && role !== 'owner') {
                    const url = request.nextUrl.clone()
                    url.pathname = '/dashboard'
                    return NextResponse.redirect(url)
                }
            }

            if (pathname.startsWith('/import-export')) {
                if (role !== 'admin' && role !== 'owner' && role !== 'member') {
                    const url = request.nextUrl.clone()
                    url.pathname = '/dashboard'
                    return NextResponse.redirect(url)
                }
            }
        }
    }

    return supabaseResponse
}
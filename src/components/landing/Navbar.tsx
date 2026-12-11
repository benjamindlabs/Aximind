'use client'

import * as React from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Menu, X } from 'lucide-react'

const navLinks = [
  { name: 'Workspace', href: '#workspace' },
  { name: 'Voice Assistant', href: '#assistant' },
  { name: 'Workflow', href: '#workflow' },
  { name: 'Integrations', href: '#capture' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [user, setUser] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  React.useEffect(() => {
    const supabase = createClient()
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        setUser(session?.user || null)
      } catch (err) {
        console.error('Navbar session check error:', err)
      } finally {
        setLoading(false)
      }
    }
    getInitialSession()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    setMobileMenuOpen(false)
    const element = document.querySelector(href)
    if (element) {
      const topOffset = 84
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - topOffset
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' })
    }
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#14221E] focus:text-[#F7F6F2] focus:text-sm focus:font-semibold"
      >
        Skip to content
      </a>

      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-200 border-b ${
          scrolled
            ? 'bg-[#F7F6F2]/95 border-[#E2DED3] backdrop-blur-sm'
            : 'bg-[#F7F6F2]/85 border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-18">
            {/* Architectural Wordmark */}
            <Link
              href="/"
              className="inline-flex items-center gap-3 min-h-[44px] pr-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320]"
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center h-8 w-8 rounded-md bg-[#14221E] text-[#F7F6F2] font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight relative"
              >
                A
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-xs bg-[#B04320]" />
              </span>
              <span className="text-base font-bold tracking-[0.16em] uppercase text-[#14221E]">
                AXIMIND
              </span>
            </Link>

            {/* Desktop Nav */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleScrollTo(e, link.href)}
                  className="px-3.5 py-2.5 min-h-[44px] inline-flex items-center text-sm font-medium text-[#33453F] hover:text-[#14221E] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320]"
                >
                  {link.name}
                </a>
              ))}
            </nav>

            {/* Desktop Actions */}
            <div className="hidden lg:flex items-center gap-3">
              {!loading && user ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#B04320] hover:bg-[#9E3919] text-white text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14221E]"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg text-sm font-semibold text-[#14221E] hover:bg-[#EFECE4] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#B04320] hover:bg-[#9E3919] text-white text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14221E]"
                  >
                    Create Free Workspace
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Button (labelled per antislop-layoutmobile) */}
            <div className="flex lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-lg border border-[#D4CFC2] bg-white text-sm font-semibold text-[#14221E] hover:bg-[#EFECE4] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320]"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
                <span>Menu</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu" id="mobile-nav-drawer">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#14221E]/55"
          />
          <div className="fixed inset-y-0 right-0 w-full max-w-xs bg-[#F7F6F2] border-l border-[#E2DED3] p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#E2DED3]">
                <span className="text-base font-bold tracking-[0.16em] uppercase text-[#14221E]">
                  AXIMIND
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex items-center justify-center h-11 w-11 rounded-lg border border-[#D4CFC2] bg-white text-[#14221E] hover:bg-[#EFECE4] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="mt-6 flex flex-col gap-2" aria-label="Mobile">
                {navLinks.map((link) => (
                  <a
                    key={link.name}
                    href={link.href}
                    onClick={(e) => handleScrollTo(e, link.href)}
                    className="min-h-[44px] px-3 flex items-center rounded-lg text-base font-semibold text-[#14221E] hover:bg-[#EFECE4] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320]"
                  >
                    {link.name}
                  </a>
                ))}
              </nav>
            </div>

            <div className="space-y-3 pt-6 border-t border-[#E2DED3]">
              {!loading && user ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#B04320] hover:bg-[#9E3919] text-white text-sm font-semibold px-4"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[#14221E] bg-white text-[#14221E] hover:bg-[#EFECE4] text-sm font-semibold px-4"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#B04320] hover:bg-[#9E3919] text-white text-sm font-semibold px-4"
                  >
                    Create Free Workspace
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

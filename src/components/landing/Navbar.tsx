'use client'

import * as React from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Menu, X, ArrowRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Navbar() {
  const [scrolled, setScrolled] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [user, setUser] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  React.useEffect(() => {
    const supabase = createClient()
    
    // Check initial session
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        setUser(session?.user || null)
      } catch (err) {
        console.error('Navbar: Error checking user session:', err)
      } finally {
        setLoading(false)
      }
    }
    getInitialSession()

    // Listen to changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null)
      setLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const navLinks = [
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Integrations', href: '#integrations' },
  ]

  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    setMobileMenuOpen(false)
    const element = document.querySelector(href)
    if (element) {
      const topOffset = 80 // navbar height offset
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - topOffset
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
    }
  }

  return (
    <>
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b ${
          scrolled
            ? 'bg-zinc-950/70 border-zinc-800/60 backdrop-blur-xl py-3.5 shadow-lg shadow-zinc-950/20'
            : 'bg-transparent border-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-12">
            
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex items-center justify-center h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-650 bg-gradient-to-tr from-indigo-600 to-violet-600 shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200">
                <Sparkles className="h-4.5 w-4.5 text-white" />
              </div>
              <span className="text-xl font-bold tracking-wider uppercase text-white">
                AXI<span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">MIND</span>
              </span>
              <Badge variant="indigo" className="text-[10px] py-0 px-1.5 font-bold uppercase tracking-wider">AI</Badge>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleScrollTo(e, link.href)}
                  className="text-sm font-medium text-zinc-400 hover:text-white transition-colors duration-200"
                >
                  {link.name}
                </a>
              ))}
            </div>

            {/* Desktop CTAs */}
            <div className="hidden md:flex items-center gap-4">
              {!loading && user ? (
                <>
                  <Link href="/dashboard">
                    <Button variant="ghost" className="text-sm font-semibold">
                      Dashboard
                    </Button>
                  </Link>
                  <Link href="/dashboard">
                    <Button variant="default" className="text-sm font-semibold group flex items-center gap-1.5">
                      Go to Console
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform duration-200" />
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost" className="text-sm font-semibold">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button variant="default" className="text-sm font-semibold group flex items-center gap-1.5">
                      Get Started
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform duration-200" />
                    </Button>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Hamburger Icon */}
            <div className="flex md:hidden">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 -mr-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors duration-200"
              >
                <Menu className="h-6 w-6" />
              </button>
            </div>

          </div>
        </div>
      </motion.nav>

      {/* Mobile Slider Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black z-50"
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 right-0 w-80 bg-zinc-950 border-l border-zinc-900 z-50 p-6 flex flex-col justify-between"
            >
              <div>
                {/* Header inside drawer */}
                <div className="flex items-center justify-between pb-6 border-b border-zinc-900">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-indigo-650 bg-gradient-to-tr from-indigo-600 to-violet-600">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <span className="text-md font-bold tracking-wider uppercase text-white">AXIMIND</span>
                  </div>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 -mr-1 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors"
                  >
                    <X className="h-5.5 w-5.5" />
                  </button>
                </div>

                {/* Mobile Links */}
                <div className="mt-8 flex flex-col gap-5">
                  {navLinks.map((link) => (
                    <a
                      key={link.name}
                      href={link.href}
                      onClick={(e) => handleScrollTo(e, link.href)}
                      className="text-base font-semibold text-zinc-300 hover:text-white hover:translate-x-1 transition-all duration-200"
                    >
                      {link.name}
                    </a>
                  ))}
                </div>
              </div>

              {/* Mobile CTA */}
              <div className="space-y-4 pt-6 border-t border-zinc-900">
                {!loading && user ? (
                  <>
                    <Link href="/dashboard" className="block w-full">
                      <Button variant="outline" className="w-full text-sm font-semibold py-5">
                        Dashboard
                      </Button>
                    </Link>
                    <Link href="/dashboard" className="block w-full">
                      <Button variant="default" className="w-full text-sm font-semibold py-5 flex items-center justify-center gap-2">
                        Go to Console
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="block w-full">
                      <Button variant="outline" className="w-full text-sm font-semibold py-5">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/signup" className="block w-full">
                      <Button variant="default" className="w-full text-sm font-semibold py-5 flex items-center justify-center gap-2">
                        Get Started
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </>
                )}
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

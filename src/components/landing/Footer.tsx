'use client'

import * as React from 'react'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'

// Custom Social SVG components
const GithubIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
  </svg>
)

const TwitterIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
)

const LinkedinIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
)

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    const element = document.querySelector(href)
    if (element) {
      const topOffset = 80
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - topOffset
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
    }
  }

  return (
    <footer className="bg-zinc-950 border-t border-zinc-900/80 pt-16 pb-12 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 pb-12 border-b border-zinc-900">
          
          {/* Logo & Tagline */}
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-650 bg-gradient-to-tr from-indigo-600 to-violet-600">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-bold tracking-wider uppercase text-white">
                AXI<span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">MIND</span>
              </span>
            </Link>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-sm">
              The premium, AI-powered CRM solution tailored for modern sales teams. Connect your systems, automate workflows, and close deals in record time.
            </p>
          </div>

          {/* Product links */}
          <div className="md:col-span-3 space-y-4">
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-widest">Product</h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="#features"
                  onClick={(e) => handleScrollTo(e, '#features')}
                  className="text-sm text-zinc-400 hover:text-white transition-colors duration-200"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={(e) => handleScrollTo(e, '#how-it-works')}
                  className="text-sm text-zinc-400 hover:text-white transition-colors duration-200"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#integrations"
                  onClick={(e) => handleScrollTo(e, '#integrations')}
                  className="text-sm text-zinc-400 hover:text-white transition-colors duration-200"
                >
                  Integrations
                </a>
              </li>
              <li>
                <a
                  href="/settings/api-keys"
                  className="text-sm text-zinc-450 text-zinc-400 hover:text-white transition-colors duration-200"
                >
                  API Keys Console
                </a>
              </li>
            </ul>
          </div>

          {/* Company links */}
          <div className="md:col-span-4 space-y-4">
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-widest">Company</h4>
            <ul className="space-y-2.5">
              <li>
                <span className="text-sm text-zinc-500 cursor-not-allowed">About Us</span>
              </li>
              <li>
                <span className="text-sm text-zinc-500 cursor-not-allowed">Careers</span>
              </li>
              <li>
                <span className="text-sm text-zinc-500 cursor-not-allowed">Terms of Service</span>
              </li>
              <li>
                <span className="text-sm text-zinc-500 cursor-not-allowed">Privacy Policy</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Footer Bottom (Social links + Copyright) */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <p className="text-xs text-zinc-500 font-medium">
            &copy; {currentYear} AXIMIND AI. All rights reserved.
          </p>

          {/* Social Icons */}
          <div className="flex items-center gap-4">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="h-8 w-8 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-center text-zinc-450 hover:text-white hover:border-zinc-700/80 hover:bg-zinc-900 transition-all duration-200"
              title="GitHub"
            >
              <GithubIcon className="h-4 w-4" />
            </a>
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noreferrer"
              className="h-8 w-8 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-center text-zinc-450 hover:text-white hover:border-zinc-700/80 hover:bg-zinc-900 transition-all duration-200"
              title="Twitter"
            >
              <TwitterIcon className="h-4 w-4" />
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="h-8 w-8 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-center text-zinc-450 hover:text-white hover:border-zinc-700/80 hover:bg-zinc-900 transition-all duration-200"
              title="LinkedIn"
            >
              <LinkedinIcon className="h-4 w-4" />
            </a>
          </div>
        </div>

      </div>
    </footer>
  )
}

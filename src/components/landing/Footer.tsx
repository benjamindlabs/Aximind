'use client'

import * as React from 'react'
import Link from 'next/link'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    const element = document.querySelector(href)
    if (element) {
      const top = element.getBoundingClientRect().top + window.pageYOffset - 84
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <footer className="bg-[#F7F6F2] border-t border-[#E2DED3] py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#E2DED3]">
          {/* Brand Summary */}
          <div className="md:col-span-6 space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-3 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320] rounded-lg"
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center h-7 w-7 rounded-md bg-[#14221E] text-[#F7F6F2] font-[family-name:var(--font-display)] text-base font-semibold relative"
              >
                A
                <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-xs bg-[#B04320]" />
              </span>
              <span className="text-base font-bold tracking-[0.16em] uppercase text-[#14221E]">
                AXIMIND
              </span>
            </Link>
            <p className="text-sm text-[#33453F] leading-relaxed max-w-md">
              CRM workspace for contacts, leads, Kanban deal stages, tasks, workflow automations, and voice-enabled assistant queries.
            </p>
          </div>

          {/* Product Anchors */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-bold text-[#14221E]">Sections</h3>
            <ul className="space-y-1">
              <li>
                <a
                  href="#workspace"
                  onClick={(e) => handleScrollTo(e, '#workspace')}
                  className="inline-flex items-center min-h-[44px] text-sm text-[#33453F] hover:text-[#14221E] transition-colors"
                >
                  CRM Workspace
                </a>
              </li>
              <li>
                <a
                  href="#assistant"
                  onClick={(e) => handleScrollTo(e, '#assistant')}
                  className="inline-flex items-center min-h-[44px] text-sm text-[#33453F] hover:text-[#14221E] transition-colors"
                >
                  Voice Assistant
                </a>
              </li>
              <li>
                <a
                  href="#workflow"
                  onClick={(e) => handleScrollTo(e, '#workflow')}
                  className="inline-flex items-center min-h-[44px] text-sm text-[#33453F] hover:text-[#14221E] transition-colors"
                >
                  Operational Flow
                </a>
              </li>
              <li>
                <a
                  href="#capture"
                  onClick={(e) => handleScrollTo(e, '#capture')}
                  className="inline-flex items-center min-h-[44px] text-sm text-[#33453F] hover:text-[#14221E] transition-colors"
                >
                  Integrations
                </a>
              </li>
            </ul>
          </div>

          {/* Account Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-bold text-[#14221E]">Account</h3>
            <ul className="space-y-1">
              <li>
                <Link
                  href="/signup"
                  className="inline-flex items-center min-h-[44px] text-sm text-[#33453F] hover:text-[#14221E] transition-colors"
                >
                  Create Workspace
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="inline-flex items-center min-h-[44px] text-sm text-[#33453F] hover:text-[#14221E] transition-colors"
                >
                  Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#33453F]">
            &copy; {currentYear} AXIMIND. All rights reserved.
          </p>
          <p className="text-xs text-[#33453F]">
            Warm Ivory &amp; Forest Slate Edition
          </p>
        </div>
      </div>
    </footer>
  )
}

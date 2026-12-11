'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'

export default function Hero() {
  const handleJumpToWorkspace = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    const el = document.querySelector('#workspace')
    if (el) {
      const top = el.getBoundingClientRect().top + window.pageYOffset - 84
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <section className="pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24 bg-[#F7F6F2] border-b border-[#E2DED3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-sm font-semibold text-[#9E3919] tracking-wide">
              CRM, Pipeline &amp; Voice Assistant
            </p>

            <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl lg:text-[3.5rem] font-medium text-[#14221E] leading-[1.08] tracking-tight">
              Run your sales pipeline without the busywork.
            </h1>

            <p className="text-base sm:text-lg text-[#33453F] max-w-xl leading-relaxed">
              AXIMIND brings contacts, companies, inbound leads, Kanban deal stages, follow-up tasks, and a voice-capable CRM assistant into one shared workspace for your team.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-2">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-lg bg-[#B04320] hover:bg-[#9E3919] text-white text-sm sm:text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14221E]"
              >
                Create Free Workspace
              </Link>
              <a
                href="#workspace"
                onClick={handleJumpToWorkspace}
                className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-lg border border-[#14221E] bg-transparent hover:bg-[#EFECE4] text-[#14221E] text-sm sm:text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04320]"
              >
                Explore the Workspace
              </a>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-[#E2DED3]">
              <div>
                <dt className="text-sm font-semibold text-[#14221E]">Pipeline Views</dt>
                <dd className="text-sm text-[#33453F] mt-0.5">Kanban board and sortable deal table</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-[#14221E]">Voice &amp; Text Chat</dt>
                <dd className="text-sm text-[#33453F] mt-0.5">Confirms before creating or editing records</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-[#14221E]">Lead Capture API</dt>
                <dd className="text-sm text-[#33453F] mt-0.5">Workspace API keys and Slack webhooks</dd>
              </div>
            </dl>
          </motion.div>

          {/* Editorial Photography Frame */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
            className="lg:col-span-6"
          >
            <figure className="rounded-2xl overflow-hidden border border-[#E2DED3] bg-white shadow-sm">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE4]">
                <img
                  src="/images/hero-team.jpg"
                  alt="Two sales leaders reviewing customer deals together at a sunlit oak table"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="px-5 py-4 bg-white border-t border-[#E2DED3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-sm font-semibold text-[#14221E]">
                  Shared workspace for sales and operations
                </span>
                <span className="text-sm text-[#33453F]">
                  Owner, Admin, Member, and Viewer roles built in
                </span>
              </figcaption>
            </figure>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

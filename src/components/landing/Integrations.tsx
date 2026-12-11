'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'

const REAL_INTEGRATIONS = [
  {
    name: 'Website Form Capture',
    detail: 'Connect external landing pages and contact forms to send verified leads straight into your workspace.',
  },
  {
    name: 'Slack Channel Alerts',
    detail: 'Connect a Slack incoming webhook in Settings to notify sales channels when new leads or deal changes happen.',
  },
  {
    name: 'Automated Follow-up Emails',
    detail: 'Dispatch EmailJS follow-up messages automatically when workflow triggers fire on new leads or stage updates.',
  },
  {
    name: 'CSV Import & Export',
    detail: 'Upload spreadsheets with interactive column mapping for contacts, leads, deals, and tasks, or export records anytime.',
  },
]

export default function Integrations() {
  return (
    <section id="capture" className="py-16 sm:py-20 lg:py-24 bg-[#EFECE4] border-b border-[#E2DED3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <figure className="rounded-2xl overflow-hidden border border-[#D4CFC2] bg-white">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E5E0D5]">
                <img
                  src="/images/integrations-studio.jpg"
                  alt="Two operations teammates collaborating over a laptop and printed plans in a daylight studio"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="px-5 py-4 bg-white border-t border-[#E2DED3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-[#33453F]">
                <span>
                  <strong className="font-semibold text-[#14221E]">Admin-controlled setup:</strong> generate keys and configure webhooks inside Settings after signing in.
                </span>
                <Link
                  href="/signup"
                  className="font-semibold text-[#9E3919] hover:text-[#B04320] underline underline-offset-4 shrink-0"
                >
                  Create Workspace
                </Link>
              </figcaption>
            </figure>
          </motion.div>

          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#9E3919]">Connected Stack</p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium text-[#14221E] leading-[1.15] tracking-tight">
                Capture leads from your forms and alert your team where they work.
              </h2>
              <p className="text-base text-[#33453F] leading-relaxed">
                Workspace owners and admins manage connection credentials, webhook URLs, and integration logs from a dedicated Settings console inside the app.
              </p>
            </div>

            <div className="divide-y divide-[#CFC9BA] border-y border-[#CFC9BA]">
              {REAL_INTEGRATIONS.map((item) => (
                <div key={item.name} className="py-4">
                  <h3 className="text-base font-bold text-[#14221E]">{item.name}</h3>
                  <p className="text-sm text-[#33453F] mt-1 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

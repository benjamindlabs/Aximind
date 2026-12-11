'use client'

import * as React from 'react'
import { motion } from 'framer-motion'

const WORKFLOW_STAGES = [
  {
    code: 'Step A',
    title: 'Capture inbound leads from forms, CSVs, or code',
    detail:
      'Add prospects manually in the dashboard, upload spreadsheets with interactive column mapping, or post directly to /api/public/leads using a workspace API key.',
  },
  {
    code: 'Step B',
    title: 'Trigger follow-ups when records change',
    detail:
      'Attach rules to lead_created, contact_created, deal_stage_changed, task_completed, or task_overdue events to create tasks, alert teammates, post to Slack, or send EmailJS notices.',
  },
  {
    code: 'Step C',
    title: 'Inspect conversion and stage velocity in Analytics',
    detail:
      'Track total revenue from won deals, win rate, average deal size, and stage-by-stage open pipeline totals without exporting to another spreadsheet.',
  },
]

export default function HowItWorks() {
  return (
    <section id="workflow" className="py-16 sm:py-20 lg:py-24 bg-[#F7F6F2] border-b border-[#E2DED3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Top Asymmetric Split: Heading + Wide Studio Photography */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-sm font-semibold text-[#9E3919]">Operational Flow</p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium text-[#14221E] leading-[1.15] tracking-tight">
              From first lead capture to closed deal review.
            </h2>
            <p className="text-base text-[#33453F] leading-relaxed">
              Every automation rule logs its execution status and result inside the Automations view so your team can audit what ran and why.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <div className="rounded-2xl overflow-hidden border border-[#E2DED3] bg-white">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#EFECE4]">
                <img
                  src="/images/workflow-review.jpg"
                  alt="Two hands reviewing a drawn sales timeline in an open notebook next to a tablet on a walnut table"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Horizontal 3-Column Editorial Ledger */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
          {WORKFLOW_STAGES.map((stage) => (
            <div key={stage.code} className="border-t-2 border-[#14221E] pt-5 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9E3919]">
                {stage.code}
              </p>
              <h3 className="text-lg font-bold text-[#14221E] leading-snug">
                {stage.title}
              </h3>
              <p className="text-sm text-[#33453F] leading-relaxed">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

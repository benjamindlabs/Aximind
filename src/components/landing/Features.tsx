'use client'

import * as React from 'react'
import { motion } from 'framer-motion'

const CRM_MODULES = [
  {
    name: 'Contacts & Companies',
    detail: 'Keep people, job titles, phone numbers, and linked company accounts organized with individual detail views.',
  },
  {
    name: 'Inbound Leads',
    detail: 'Filter leads by status and priority, or accept incoming leads directly from your website forms.',
  },
  {
    name: 'Kanban Deal Pipeline',
    detail: 'Drag deals across custom stages in board view, or switch to the list view to compare values and close dates.',
  },
  {
    name: 'Tasks & Activity Log',
    detail: 'Record calls, emails, and meetings alongside today and overdue tasks tied to contacts and deals.',
  },
  {
    name: 'Pipeline Analytics',
    detail: 'Inspect won deal totals, conversion rate, average deal size, and stage distribution over 7D, 30D, 90D, or 12M.',
  },
  {
    name: 'CSV Import & Export',
    detail: 'Auto-map CSV columns for contacts, leads, deals, or tasks, preview rows, and export clean records anytime.',
  },
]

const ASSISTANT_PROMPTS = [
  {
    id: 'deals',
    label: 'Check open deals',
    prompt: 'How many open deals do I have right now?',
    tool: 'get_deals({ status: "open" })',
    requiresConfirm: false,
    reply: 'Reads live deals from your workspace, sums total open pipeline value, and answers in text and optional voice.',
  },
  {
    id: 'create',
    label: 'Create with confirmation',
    prompt: 'Create a contact named Sarah Johnson',
    tool: 'create_contact({ first_name: "Sarah", last_name: "Johnson" })',
    requiresConfirm: true,
    reply: 'Pauses and asks you to click Confirm before writing the new contact to your workspace database.',
  },
  {
    id: 'memory',
    label: 'Recall client notes',
    prompt: 'Remember that Acme Corp prefers email updates on Fridays',
    tool: 'remember_fact({ key: "acme_corp_preference", value: "..." })',
    requiresConfirm: false,
    reply: 'Saves persistent workspace memory so future chat sessions can recall account preferences on demand.',
  },
]

export default function Features() {
  const [activePromptId, setActivePromptId] = React.useState(ASSISTANT_PROMPTS[0].id)
  const activePrompt = ASSISTANT_PROMPTS.find((item) => item.id === activePromptId) || ASSISTANT_PROMPTS[0]

  return (
    <>
      {/* Band 1: Warm Stone Asymmetric Workspace Overview */}
      <section id="workspace" className="py-16 sm:py-20 lg:py-24 bg-[#EFECE4] border-b border-[#E2DED3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Image Column */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 space-y-4 lg:sticky lg:top-24"
            >
              <figure className="rounded-2xl overflow-hidden border border-[#D4CFC2] bg-white">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#E5E0D5]">
                  <img
                    src="/images/pipeline-desk.jpg"
                    alt="Laptop, open planner, brass pen, and coffee cup on a sunlit oak and travertine desk"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="p-5 bg-white border-t border-[#E2DED3]">
                  <p className="text-sm font-semibold text-[#14221E]">
                    Workspace-scoped data isolation
                  </p>
                  <p className="text-sm text-[#33453F] mt-1 leading-relaxed">
                    Every contact, lead, deal, task, and activity belongs to your team workspace with role-based permissions for Owners, Admins, Members, and Viewers.
                  </p>
                </figcaption>
              </figure>
            </motion.div>

            {/* Right Typographic Module Ledger */}
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3 max-w-2xl">
                <p className="text-sm font-semibold text-[#9E3919]">Inside the CRM</p>
                <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium text-[#14221E] leading-[1.15] tracking-tight">
                  One place for every customer record and deal stage.
                </h2>
                <p className="text-base text-[#33453F] leading-relaxed">
                  Instead of jumping between spreadsheets, task lists, and chat threads, each record links directly to its contacts, company, tasks, and logged interactions.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 pt-2">
                {CRM_MODULES.map((mod) => (
                  <div
                    key={mod.name}
                    className="pt-4 border-t border-[#CFC9BA]"
                  >
                    <h3 className="text-base font-bold text-[#14221E]">
                      {mod.name}
                    </h3>
                    <p className="text-sm text-[#33453F] mt-1.5 leading-relaxed">
                      {mod.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Deep Forest Contrast Section for Voice & Text CRM Assistant */}
      <section id="assistant" className="py-16 sm:py-20 lg:py-24 bg-[#14221E] text-[#F7F6F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Interactive Assistant Walkthrough */}
            <div className="lg:col-span-7 space-y-7">
              <div className="space-y-3 max-w-2xl">
                <p className="text-sm font-semibold text-[#E07A57]">Voice &amp; Text Assistant</p>
                <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium text-[#F7F6F2] leading-[1.15] tracking-tight">
                  Ask questions by voice or keyboard, and approve every edit before it saves.
                </h2>
                <p className="text-base text-[#D6DFDA] leading-relaxed">
                  Available as a full workspace page or a floating widget on every screen. It reads your live CRM records, speaks answers aloud when voice is enabled, and prompts you to confirm before creating or updating anything.
                </p>
              </div>

              {/* Interactive Prompt Switcher */}
              <div className="space-y-4">
                <div
                  role="tablist"
                  aria-label="Assistant example prompts"
                  className="flex flex-wrap gap-2.5"
                >
                  {ASSISTANT_PROMPTS.map((item) => {
                    const isSelected = item.id === activePromptId
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActivePromptId(item.id)}
                        className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A57] ${
                          isSelected
                            ? 'bg-[#B04320] text-white'
                            : 'bg-[#1D302B] text-[#D6DFDA] border border-[#2C453E] hover:bg-[#253D36]'
                        }`}
                      >
                        {item.label}
                      </button>
                    )
                  })}
                </div>

                <div
                  role="tabpanel"
                  className="rounded-xl bg-[#0E1815] border border-[#294039] p-5 sm:p-6 space-y-4"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E07A57]">
                      Spoken or typed prompt
                    </p>
                    <p className="text-base sm:text-lg font-medium text-[#F7F6F2] mt-1">
                      &ldquo;{activePrompt.prompt}&rdquo;
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#223630] grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#D6DFDA]">
                        CRM Tool Executed
                      </p>
                      <code className="block mt-1.5 text-xs sm:text-sm font-[family-name:var(--font-code)] text-[#F7F6F2] bg-[#172622] px-3 py-2 rounded-md border border-[#294039] overflow-x-auto">
                        {activePrompt.tool}
                      </code>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#D6DFDA]">
                        Safeguard &amp; Output
                      </p>
                      <p className="text-sm text-[#D6DFDA] mt-1.5 leading-relaxed">
                        {activePrompt.reply}
                      </p>
                      {activePrompt.requiresConfirm && (
                        <p className="text-xs font-semibold text-[#E07A57] mt-2">
                          Requires explicit Confirm click before execution
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Editorial Voice Portrait */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5"
            >
              <figure className="rounded-2xl overflow-hidden border border-[#2C453E] bg-[#1A2B26]">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#1D302B]">
                  <img
                    src="/images/voice-collaboration.jpg"
                    alt="Account executive speaking naturally at a sunlit timber desk with a laptop"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="p-5 border-t border-[#2C453E]">
                  <p className="text-sm font-semibold text-[#F7F6F2]">
                    Built-in voice input and spoken replies
                  </p>
                  <p className="text-sm text-[#D6DFDA] mt-1 leading-relaxed">
                    Uses browser speech recognition with automatic Whisper transcription fallback so voice queries work across desktop browsers.
                  </p>
                </figcaption>
              </figure>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  )
}

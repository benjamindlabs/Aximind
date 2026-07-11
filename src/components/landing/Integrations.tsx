'use client'

import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Sparkles, Terminal, Shield, Database, Link2, Copy, Check } from 'lucide-react'
import { motion } from 'framer-motion'

// Custom Slack SVG Icon
const SlackIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523 2.528 2.528 0 0 1-2.522-2.523 2.528 2.528 0 0 1 2.522-2.52h2.52v2.52zm1.261 0a2.528 2.528 0 0 1 2.52-2.52h5.043a2.528 2.528 0 0 1 2.522 2.52v5.042a2.528 2.528 0 0 1-2.522 2.52H8.823a2.528 2.528 0 0 1-2.52-2.52v-5.042zM8.823 5.043a2.528 2.528 0 0 1-2.52-2.522A2.528 2.528 0 0 1 8.823 0a2.528 2.528 0 0 1 2.52 2.522v2.521h-2.52zm0 1.261a2.528 2.528 0 0 1 2.52 2.52v5.043a2.528 2.528 0 0 1-2.52 2.522H3.78a2.528 2.528 0 0 1-2.522-2.522V8.824a2.528 2.528 0 0 1 2.522-2.52h5.043zm10.135 3.779a2.528 2.528 0 0 1 2.522-2.52 2.528 2.528 0 0 1 2.52 2.52 2.528 2.528 0 0 1-2.52 2.522h-2.522v-2.522zm-1.262 0a2.528 2.528 0 0 1-2.52 2.522h-5.043a2.528 2.528 0 0 1-2.522-2.522V3.78a2.528 2.528 0 0 1 2.522-2.522h5.043a2.528 2.528 0 0 1 2.52 2.522v5.043zm-3.779 10.135a2.528 2.528 0 0 1 2.52 2.522 2.528 2.528 0 0 1-2.52 2.52 2.528 2.528 0 0 1-2.522-2.52v-2.522h2.522zm0-1.262a2.528 2.528 0 0 1-2.52-2.52v-5.043a2.528 2.528 0 0 1 2.52-2.522h5.043a2.528 2.528 0 0 1 2.522 2.522v5.043a2.528 2.528 0 0 1-2.522 2.52h-5.043z"/>
  </svg>
)

export default function Integrations() {
  const [copied, setCopied] = React.useState(false)
  const codeSnippet = `curl -X POST https://aximind.ai/api/public/leads \\
  -H "Authorization: Bearer aximind_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "jane.doe@acme.com",
    "name": "Jane Doe",
    "company": "Acme Corporation",
    "phone": "+1234567890",
    "source": "api"
  }'`

  const handleCopy = () => {
    navigator.clipboard.writeText(codeSnippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const integrations = [
    {
      name: 'HubSpot',
      icon: Database,
      description: 'Sync customer histories and contact lists automatically. Maintain deal pipeline consistency without manual uploads.',
    },
    {
      name: 'Salesforce',
      icon: Shield,
      description: 'Sync client milestones and sales pipelines bidirectionally. Maintain enterprise-level workflows.',
    },
    {
      name: 'Slack Alerts',
      icon: SlackIcon,
      description: 'Notify your sales reps immediately when new leads match ideal profiles, right inside target workspace channels.',
    },
    {
      name: 'REST APIs & Webhooks',
      icon: Link2,
      description: 'Integrate custom apps and contact forms in minutes. Trigger downstream webhooks on pipeline transitions.',
    },
  ]

  return (
    <section id="integrations" className="py-20 lg:py-28 bg-zinc-950/80 relative">
      <div className="absolute top-1/3 left-1/3 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 lg:mb-20">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5 }}
            className="flex justify-center mb-4"
          >
            <Badge variant="indigo" className="py-1 px-4 gap-1.5 text-xs font-semibold tracking-wider">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
              INTEGRATIONS
            </Badge>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight"
          >
            Works With Your Stack
          </motion.h2>
        </div>

        {/* Content Split: Integrations Grid & Code snippet console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Integrations cards list */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {integrations.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ type: 'spring', stiffness: 80, damping: 14, delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className="flex"
              >
                <Card className="border border-zinc-800 bg-zinc-900/10 hover:bg-zinc-900/30 hover:border-indigo-500/30 rounded-xl p-5 flex flex-col justify-between group w-full">
                  <CardHeader className="p-0">
                    <div className="h-9 w-9 rounded-lg bg-zinc-800/40 border border-zinc-850 flex items-center justify-center text-zinc-400 group-hover:text-indigo-400 group-hover:border-indigo-500/20 transition-all duration-300">
                      <item.icon className="h-4.5 w-4.5" />
                    </div>
                    <CardTitle className="mt-4 text-md font-bold text-zinc-100 group-hover:text-white">
                      {item.name}
                    </CardTitle>
                    <CardDescription className="mt-2 text-xs leading-relaxed text-zinc-400 group-hover:text-zinc-300">
                      {item.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Interactive Code Mockup Console */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 flex flex-col justify-between bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl relative min-h-[350px]"
          >
            {/* Console top header bar */}
            <div className="px-4 py-3 bg-zinc-900/60 border-b border-zinc-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-zinc-500" />
                <span className="text-xs font-mono font-bold text-zinc-400">POST /api/public/leads</span>
              </div>
              <div className="flex items-center gap-2">
                {/* Visual window control buttons */}
                <div className="h-2 w-2 rounded-full bg-zinc-700" />
                <div className="h-2 w-2 rounded-full bg-zinc-700" />
                <div className="h-2 w-2 rounded-full bg-zinc-700" />
              </div>
            </div>

            {/* Console body content */}
            <div className="p-5 flex-1 flex flex-col justify-between">
              <pre className="text-xs font-mono text-indigo-350 leading-relaxed overflow-x-auto whitespace-pre select-all text-zinc-300 bg-zinc-950 p-3.5 rounded-lg border border-zinc-900">
                <code>{codeSnippet}</code>
              </pre>

              {/* Console Action Bar */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-900 pt-4">
                <span className="text-[11px] text-zinc-500 leading-none">
                  For auth tokens, go to{' '}
                  <a href="/settings/api-keys" className="text-indigo-400 hover:underline">
                    Settings → API Keys
                  </a>
                </span>
                <Button
                  onClick={handleCopy}
                  size="sm"
                  variant="outline"
                  className="gap-2 text-xs py-1.5 px-3 min-w-[90px] cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-zinc-400" />
                      Copy Code
                    </>
                  )}
                </Button>
              </div>
            </div>
            
            {/* Interactive tag badge */}
            <span className="absolute bottom-4 left-4 h-2 w-2 rounded-full bg-indigo-500 animate-pulse hidden" />
          </motion.div>

        </div>

      </div>
    </section>
  )
}

'use client'

import * as React from 'react'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Sparkles, 
  Target, 
  Key, 
  Bot, 
  BarChart3, 
  Zap, 
  Activity, 
  Layers, 
  Tablet 
} from 'lucide-react'
import { motion } from 'framer-motion'

export default function Features() {
  const features = [
    {
      icon: Target,
      title: 'Automatic Lead Capture',
      description: 'Sync leads automatically using our secure public API endpoint. Validates emails, stores consent metrics, and updates existing entries seamlessly.',
    },
    {
      icon: Key,
      title: 'API Key Management',
      description: 'Create and revoke API access tokens instantly in your Settings panel. Securely authenticate external hooks and tools in one click.',
    },
    {
      icon: Bot,
      title: 'Context-Aware AI Assistant',
      description: 'A fine-tuned assistant widget loaded with your contacts, deals, and notes. Ask questions, draft follow-up emails, and generate summaries.',
    },
    {
      icon: BarChart3,
      title: 'Advanced Pipeline Analytics',
      description: 'Analyze deals, conversion rates, and revenue projections using interactive charts. Identify pipeline bottlenecks before they happen.',
    },
    {
      icon: Zap,
      title: 'Smart Automations & Tasks',
      description: 'Trigger immediate alerts on Slack, schedule task reminders, and update lead stages dynamically when events occur.',
    },
    {
      icon: Activity,
      title: 'Moesif API Monitoring',
      description: 'Rest easy with active API monitoring. Track lead insertion logs, inspect request latencies, and troubleshoot integrations instantly.',
    },
    {
      icon: Layers,
      title: 'PostHog Telemetry Support',
      description: 'Built-in tracking records lead origin, conversions, and user actions. Fine-tune your sales funnel with raw behavior statistics.',
    },
    {
      icon: Tablet,
      title: 'Ultra-Responsive Console',
      description: 'Manage companies, contacts, and tasks on any mobile screen or tablet. Beautiful layout designed for modern on-the-go teams.',
    },
  ]

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.08,
      },
    },
  } as const

  const cardVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 70, damping: 14 },
    },
  } as const

  return (
    <section id="features" className="py-20 lg:py-28 bg-zinc-950/80 relative">
      {/* Decorative center glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />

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
              FEATURES
            </Badge>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight"
          >
            Everything You Need to Close Deals
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-4 text-base sm:text-lg text-zinc-400 leading-relaxed"
          >
            AI-powered tools designed to help your sales team work smarter, not harder.
          </motion.p>
        </div>

        {/* Feature Cards Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              variants={cardVariants}
              whileHover={{ y: -8, scale: 1.02 }}
              className="flex h-full"
            >
              <Card className="border border-zinc-800 bg-zinc-900/20 hover:bg-zinc-900/40 hover:border-indigo-500/50 shadow-xs hover:shadow-indigo-500/10 rounded-xl flex flex-col justify-between h-full group">
                <CardHeader className="p-6">
                  {/* Icon */}
                  <div className="h-10 w-10 rounded-xl bg-zinc-800/40 border border-zinc-800/80 flex items-center justify-center text-zinc-300 group-hover:text-indigo-400 group-hover:border-indigo-500/30 transition-all duration-300">
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="mt-4 text-lg font-bold text-zinc-100 group-hover:text-white transition-colors duration-200">
                    {feature.title}
                  </CardTitle>
                  <CardDescription className="mt-2 text-sm text-zinc-400 leading-relaxed group-hover:text-zinc-300 transition-colors duration-200">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>
          ))}
        </motion.div>

      </div>
    </section>
  )
}

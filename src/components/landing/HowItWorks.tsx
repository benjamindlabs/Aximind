'use client'

import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Terminal, Cpu, CheckSquare } from 'lucide-react'
import { motion } from 'framer-motion'

export default function HowItWorks() {
  const steps = [
    {
      number: '01',
      icon: Terminal,
      title: 'Integrate Your Sources',
      description: 'Generate a secure token inside API Keys settings. Hook up your website forms or server scripts to stream leads to AXIMIND instantly.',
    },
    {
      number: '02',
      icon: Cpu,
      title: 'AI Scores & Enriches',
      description: 'Our backend models process incoming leads in real-time, validate profiles, assign quality scores, and automatically alert assigned sales reps.',
    },
    {
      number: '03',
      icon: CheckSquare,
      title: 'Close Deals Smarter',
      description: 'Use the interactive workspace dashboard. Generate AI summaries, complete scheduled follow-up tasks, and track pipeline metrics automatically.',
    },
  ]

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.2,
      },
    },
  } as const

  const stepVariants = {
    hidden: { opacity: 0, y: 35 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 60, damping: 13 },
    },
  } as const

  return (
    <section id="how-it-works" className="py-20 lg:py-28 bg-zinc-950 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute right-0 top-1/4 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5 }}
            className="flex justify-center mb-4"
          >
            <Badge variant="indigo" className="py-1 px-4 gap-1.5 text-xs font-semibold tracking-wider">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
              HOW IT WORKS
            </Badge>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight"
          >
            From Lead to Deal in 3 Simple Steps
          </motion.h2>
        </div>

        {/* Steps Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="relative grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-16"
        >
          {/* Connector Line (Desktop only) */}
          <div className="hidden lg:block absolute top-[68px] left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-indigo-500/10 via-indigo-500/30 to-violet-500/10 z-0" />

          {steps.map((step, idx) => (
            <motion.div
              key={idx}
              variants={stepVariants}
              className="relative flex flex-col items-center text-center z-10 group"
            >
              {/* Step circle container */}
              <div className="relative flex items-center justify-center h-24 w-24 rounded-full border border-zinc-800 bg-zinc-950 group-hover:border-indigo-500 group-hover:shadow-lg group-hover:shadow-indigo-500/10 transition-all duration-300">
                
                {/* Number index indicator */}
                <span className="absolute -top-1 -right-1 text-xs font-bold font-mono py-0.5 px-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
                  {step.number}
                </span>

                {/* Step icon */}
                <step.icon className="h-8 w-8 text-zinc-400 group-hover:text-indigo-400 transition-colors duration-300" />
              </div>

              {/* Title & Description */}
              <h3 className="mt-6 text-xl font-bold text-white group-hover:text-indigo-350 transition-colors duration-200">
                {step.title}
              </h3>
              <p className="mt-3 text-sm text-zinc-400 leading-relaxed max-w-sm">
                {step.description}
              </p>
            </motion.div>
          ))}
        </motion.div>

      </div>
    </section>
  )
}

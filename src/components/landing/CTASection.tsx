'use client'

import * as React from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'

export default function CTASection() {
  return (
    <section className="py-20 lg:py-28 bg-zinc-950 relative overflow-hidden">
      {/* Intense Radial Glow Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-indigo-950/20 to-transparent pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-indigo-650/15 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, type: 'spring', stiffness: 70, damping: 14 }}
          className="border border-zinc-800 bg-zinc-900/20 backdrop-blur-xl rounded-3xl p-8 sm:p-12 md:p-16 text-center relative overflow-hidden shadow-2xl"
        >
          {/* Subtle Grid pattern overlay inside the box */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:3rem_3rem] opacity-20" />
          
          <div className="relative z-10 space-y-6 max-w-2xl mx-auto">
            {/* Sparkle emblem */}
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 mb-2">
              <Sparkles className="h-6 w-6 animate-pulse" />
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Ready to Transform Your Sales Process?
            </h2>

            <p className="text-base sm:text-lg text-zinc-400 leading-relaxed">
              Join thousands of sales teams already using AXIMIND to automate lead capturing, score key metrics, and close contracts faster.
            </p>

            <div className="pt-4 flex flex-col sm:flex-row justify-center items-center gap-4">
              <Link href="/signup" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto text-base font-semibold px-10 py-6 bg-indigo-650 hover:bg-indigo-500 cursor-pointer shadow-lg shadow-indigo-600/35 hover:scale-105 active:scale-98 transition-all">
                  Get Started Free
                </Button>
              </Link>
              <Link href="/login" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-base font-semibold px-10 py-6 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-900/60 cursor-pointer hover:scale-105 active:scale-98 transition-all">
                  Sign In to Account
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

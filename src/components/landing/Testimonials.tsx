'use client'

import * as React from 'react'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Star } from 'lucide-react'
import { motion } from 'framer-motion'

export default function Testimonials() {
  const reviews = [
    {
      name: 'Sarah Jenkins',
      role: 'VP of Sales',
      company: 'CloudScale Inc.',
      avatar: 'SJ',
      quote: 'Implementing AXIMIND transformed our lead conversion cycle overnight. The API key setup was a breeze, and the AI chatbot assistant helps our reps draft context-aware emails instantly. Our average deal velocity doubled.',
      gradient: 'from-blue-500/20 to-indigo-500/20 text-indigo-300 border-indigo-500/25',
    },
    {
      name: 'David Chen',
      role: 'Co-founder & CRO',
      company: 'ApexCRM',
      avatar: 'DC',
      quote: 'Streaming lead info via their public POST endpoints saved us dozens of engineering hours. Having Moesif API logs and PostHog metrics built-in makes integration diagnostics fully transparent, and the console is blazing fast.',
      gradient: 'from-violet-500/20 to-purple-500/20 text-purple-300 border-purple-500/25',
    },
    {
      name: 'Elena Rodriguez',
      role: 'Head of Sales Development',
      company: 'FinFlow Technologies',
      avatar: 'ER',
      quote: 'The AI lead scoring is highly accurate. My representatives now know exactly who to call first rather than guessing. The automated triggers and task creations save us countless hours of manual copy-pasting every day.',
      gradient: 'from-pink-500/20 to-rose-500/20 text-rose-300 border-rose-500/25',
    },
  ]

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1,
      },
    },
  } as const

  const itemVariants = {
    hidden: { opacity: 0, y: 25 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 70, damping: 14 },
    },
  } as const

  return (
    <section id="testimonials" className="py-20 lg:py-28 bg-zinc-950 relative overflow-hidden">
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-violet-650/5 bg-violet-600/5 rounded-full blur-3xl pointer-events-none" />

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
              TESTIMONIALS
            </Badge>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight"
          >
            Loved by Sales Teams
          </motion.h2>
        </div>

        {/* Reviews Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8"
        >
          {reviews.map((review, idx) => (
            <motion.div
              key={idx}
              variants={itemVariants}
              whileHover={{ y: -6, scale: 1.015 }}
              className="flex"
            >
              <Card className="border border-zinc-800/80 bg-zinc-900/10 hover:bg-zinc-900/35 hover:border-zinc-700/80 rounded-xl flex flex-col justify-between p-6 w-full transition-all duration-300">
                <CardContent className="p-0 flex flex-col justify-between h-full space-y-6">
                  
                  {/* Rating Stars & Quote */}
                  <div className="space-y-4">
                    <div className="flex gap-1.5 text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="h-4.5 w-4.5 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-zinc-300 leading-relaxed italic">
                      "{review.quote}"
                    </p>
                  </div>

                  {/* Profile info footer */}
                  <div className="flex items-center gap-3.5 border-t border-zinc-900 pt-4">
                    {/* Initials Avatar */}
                    <div className={`h-10 w-10 rounded-full bg-gradient-to-br border flex items-center justify-center text-xs font-bold shrink-0 ${review.gradient}`}>
                      {review.avatar}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-200 truncate">
                        {review.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate font-medium">
                        {review.role}, {review.company}
                      </p>
                    </div>
                  </div>

                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

      </div>
    </section>
  )
}

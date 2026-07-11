'use client'

import * as React from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sparkles, ArrowRight, Play, Server, Zap, Users, Trophy } from 'lucide-react'
import { motion, useInView } from 'framer-motion'

function CountUp({ to, suffix = "", duration = 1.5 }: { to: number; suffix?: string; duration?: number }) {
  const [count, setCount] = React.useState(0)
  const ref = React.useRef(null)
  const isInView = useInView(ref, { once: true, amount: 0.3 })

  React.useEffect(() => {
    if (!isInView) return

    let start = 0
    const end = to
    const totalSteps = 40
    const stepTime = (duration * 1000) / totalSteps
    const increment = end / totalSteps

    const timer = setInterval(() => {
      start += increment
      if (start >= end) {
        setCount(end)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, stepTime)

    return () => clearInterval(timer)
  }, [isInView, to, duration])

  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  )
}

export default function Hero() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15
      }
    }
  } as const

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 80, damping: 15 } }
  } as const

  const handleSeeFeatures = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    const element = document.querySelector('#features')
    if (element) {
      const topOffset = 80
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - topOffset
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-zinc-950 overflow-hidden pt-28 pb-16 lg:pb-24">
      {/* Dynamic Background Blurs */}
      <div className="absolute top-1/6 left-1/4 -translate-x-1/2 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_60%,#09090b_100%)] pointer-events-none" />

      {/* Grid Pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Hero Left Content */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 space-y-8 flex flex-col items-center lg:items-start text-center lg:text-left"
          >
            {/* badge */}
            <motion.div variants={itemVariants}>
              <Badge variant="indigo" className="py-1 px-4 gap-1.5 text-xs font-semibold tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                AI-POWERED CRM
              </Badge>
            </motion.div>

            {/* Title */}
            <motion.h1 
              variants={itemVariants} 
              className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.1]"
            >
              AI-Powered CRM for <br />
              <span className="bg-gradient-to-r from-indigo-450 via-purple-400 to-pink-500 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-550 bg-clip-text text-transparent drop-shadow-sm">
                Modern Sales Teams
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              variants={itemVariants}
              className="text-lg text-zinc-400 max-w-xl leading-relaxed"
            >
              AXIMIND automates lead capture via secure APIs, scores opportunities with fine-tuned AI model insights, and guides your sales reps step-by-step to close deals 3x faster.
            </motion.p>

            {/* CTAs */}
            <motion.div 
              variants={itemVariants} 
              className="flex flex-wrap items-center justify-center lg:justify-start gap-4 w-full"
            >
              <Link href="/signup">
                <Button size="lg" className="w-full sm:w-auto font-semibold px-8 cursor-pointer hover:scale-105 active:scale-98 transition-all">
                  Get Started Free
                </Button>
              </Link>
              <Button 
                onClick={handleSeeFeatures}
                variant="outline" 
                size="lg" 
                className="w-full sm:w-auto font-semibold px-8 cursor-pointer hover:scale-105 active:scale-98 transition-all"
              >
                See Features
              </Button>
            </motion.div>

            {/* Stats row */}
            <motion.div 
              variants={itemVariants} 
              className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-8 border-t border-zinc-900 w-full"
            >
              <div className="space-y-1">
                <p className="text-3xl font-bold text-white tracking-tight">
                  <CountUp to={99} suffix="%" />
                </p>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Uptime Guarantee</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-bold text-white tracking-tight">
                  <CountUp to={10} suffix="M+" />
                </p>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Leads Tracked</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-bold text-white tracking-tight">
                  <CountUp to={3} suffix=".2x" />
                </p>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Faster Deals</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-bold text-white tracking-tight">
                  <CountUp to={50} suffix="K+" />
                </p>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Daily Automations</p>
              </div>
            </motion.div>

          </motion.div>

          {/* Hero Right empty div for 3D Scene placeholder */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="lg:col-span-5 h-[320px] lg:h-[480px] w-full rounded-2xl border border-zinc-900 bg-zinc-950/40 relative overflow-hidden flex items-center justify-center group"
          >
            {/* Radial glow in center */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-purple-500/5 group-hover:scale-105 transition-transform duration-500" />
            <div className="absolute h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />
            
            {/* Visual tech grid/rings overlay in place of 3D for premium representation */}
            <div className="z-10 text-center space-y-4 px-6 select-none pointer-events-none">
              <div className="h-16 w-16 mx-auto rounded-full border border-indigo-500/35 bg-indigo-950/40 flex items-center justify-center animate-bounce" style={{ animationDuration: '3s' }}>
                <Sparkles className="h-6 w-6 text-indigo-400" />
              </div>
              <h3 className="text-lg font-bold text-zinc-200 tracking-wide uppercase">Interactive 3D Workspace</h3>
              <p className="text-sm text-zinc-500 max-w-xs mx-auto leading-relaxed">
                Connect your lead endpoints. Visualize pipeline distribution and triggers in real-time.
              </p>
              <div className="flex justify-center gap-4 text-xs font-semibold text-zinc-500 pt-2">
                <span className="flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-amber-500" /> Realtime</span>
                <span className="flex items-center gap-1"><Server className="h-3.5 w-3.5 text-blue-500" /> APIs Active</span>
              </div>
            </div>
            
            {/* Corner tech indicators */}
            <div className="absolute top-4 left-4 h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <div className="absolute top-4 left-4 h-2 w-2 rounded-full bg-emerald-500" />
            <span className="absolute top-3 left-8 text-[10px] text-emerald-400 font-bold uppercase tracking-wider">LIVE NODE CONNECTED</span>
          </motion.div>

        </div>
      </div>
    </div>
  )
}

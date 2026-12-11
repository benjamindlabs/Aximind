'use client'

import Navbar from '@/components/landing/Navbar'
import Hero from '@/components/landing/Hero'
import Features from '@/components/landing/Features'
import HowItWorks from '@/components/landing/HowItWorks'
import Integrations from '@/components/landing/Integrations'
import CTASection from '@/components/landing/CTASection'
import Footer from '@/components/landing/Footer'

export default function Home() {
  return (
    <div
      className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#14221E] font-[family-name:var(--font-body)] selection:bg-[#B04320]/20 selection:text-[#14221E] overflow-x-clip"
    >
      <Navbar />
      <main id="main-content" className="flex-1">
        <Hero />
        <Features />
        <HowItWorks />
        <Integrations />
        <CTASection />
      </main>
      <Footer />
    </div>
  )
}

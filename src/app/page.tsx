'use client'

import Navbar from '@/components/landing/Navbar'
import Hero from '@/components/landing/Hero'
import Features from '@/components/landing/Features'
import HowItWorks from '@/components/landing/HowItWorks'
import Integrations from '@/components/landing/Integrations'
import Testimonials from '@/components/landing/Testimonials'
import CTASection from '@/components/landing/CTASection'
import Footer from '@/components/landing/Footer'

export default function Home() {
  return (
    <div className="bg-zinc-950 min-h-screen flex flex-col text-white font-sans scroll-smooth">
      <Navbar />
      <Hero />
      <Features />
      <HowItWorks />
      <Integrations />
      <Testimonials />
      <CTASection />
      <Footer />
    </div>
  )
}

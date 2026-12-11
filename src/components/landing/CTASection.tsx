'use client'

import * as React from 'react'
import Link from 'next/link'

export default function CTASection() {
  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#F7F6F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl overflow-hidden border border-[#243B34] bg-[#14221E] grid grid-cols-1 lg:grid-cols-12">
          {/* Copy Side */}
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-6">
            <p className="text-sm font-semibold text-[#E07A57]">
              Ready in minutes
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium text-[#F7F6F2] leading-[1.12] tracking-tight">
              Set up a workspace for your sales team today.
            </h2>
            <p className="text-base text-[#D6DFDA] leading-relaxed max-w-lg">
              Create your account to provision a workspace automatically, import your existing contacts via CSV, and run your pipeline from one screen.
            </p>
            <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-lg bg-[#B04320] hover:bg-[#9E3919] text-white text-sm sm:text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F6F2]"
              >
                Create Free Workspace
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-lg border border-[#3B5950] text-[#F7F6F2] hover:bg-[#1D302B] text-sm sm:text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A57]"
              >
                Sign In to Account
              </Link>
            </div>
          </div>

          {/* Photography Side */}
          <div className="lg:col-span-6 min-h-[260px] sm:min-h-[340px] bg-[#1D302B]">
            <img
              src="/images/cta-office.jpg"
              alt="Founder working on a laptop on a forest-green bench inside a sunlit office lounge"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

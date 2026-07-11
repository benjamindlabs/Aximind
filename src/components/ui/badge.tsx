import * as React from "react"
import { cn } from "@/lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'indigo'
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30",
        // Variants
        variant === 'default' && "border-transparent bg-zinc-100 text-zinc-900 hover:bg-zinc-200",
        variant === 'secondary' && "border-transparent bg-zinc-800 text-zinc-100 hover:bg-zinc-700",
        variant === 'outline' && "border-zinc-800 text-zinc-300",
        variant === 'indigo' && "border-indigo-500/30 bg-indigo-500/10 text-indigo-400",
        className
      )}
      {...props}
    />
  )
}

export { Badge }

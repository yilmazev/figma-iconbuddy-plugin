import type { ReactNode } from "react"

type CircularProgressRingProps = {
  progress: number
  children: ReactNode
  className?: string
  size?: "default" | "sm"
  active?: boolean
}

export default function CircularProgressRing({
  progress,
  children,
  className = "",
  size = "default",
  active = false
}: CircularProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, progress))
  const show = active && clamped < 1
  const isSm = size === "sm"
  const r = isSm ? 14 : 16
  const viewBox = isSm ? "0 0 32 32" : "0 0 36 36"
  const center = isSm ? 16 : 18
  const circumference = 2 * Math.PI * r
  const offset = circumference * (1 - clamped)

  return (
    <span className={`relative inline-flex ${className}`}>
      {show && (
        <svg
          className={
            isSm
              ? "pointer-events-none absolute -inset-0.5 h-[calc(100%+4px)] w-[calc(100%+4px)]"
              : "pointer-events-none absolute -left-1 -top-1 h-[calc(100%+8px)] w-[calc(100%+8px)]"
          }
          viewBox={viewBox}
          aria-hidden
        >
          <circle
            cx={center}
            cy={center}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="text-white/15"
          />
          <circle
            cx={center}
            cy={center}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="text-white"
            transform={`rotate(-90 ${center} ${center})`}
          />
        </svg>
      )}
      {children}
    </span>
  )
}
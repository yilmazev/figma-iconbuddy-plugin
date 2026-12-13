import { useEffect, useRef } from "react"
import type { IconStyleTab, IconStyleTabKey } from "../../lib/iconStyleVariants"

type IconStyleTabsProps = {
  tabs: IconStyleTab[]
  value: IconStyleTabKey
  onChange: (key: IconStyleTabKey) => void
}

export default function IconStyleTabs({ tabs, value, onChange }: IconStyleTabsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const active = scroller.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
    active?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" })
  }, [value, tabs])

  if (!tabs.some((tab) => tab.key === "all")) return null

  return (
    <div
      ref={scrollerRef}
      className="w-full min-w-0 touch-pan-x overflow-x-auto overscroll-x-contain pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div
        className="inline-flex w-max max-w-none gap-0.5 rounded-full bg-white/[0.08] p-1"
        role="tablist"
        aria-label="Icon style"
      >
        {tabs.map((tab) => {
          const active = tab.key === value
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.key)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all ${active
                ? "bg-white text-stone-900 shadow-sm shadow-black/20"
                : "text-neutral-400 hover:text-neutral-200"
                }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
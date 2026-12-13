import type { IconStyleKey, IconStyleTab } from "../../lib/iconStyleVariants"

type IconStyleTabsProps = {
  tabs: IconStyleTab[]
  value: IconStyleKey
  onChange: (key: IconStyleKey) => void
}

export default function IconStyleTabs({ tabs, value, onChange }: IconStyleTabsProps) {
  if (tabs.length <= 1) return null

  return (
    <div className="overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div
        className="inline-flex min-w-full gap-0.5 rounded-full bg-white/[0.08] p-1"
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
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${active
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
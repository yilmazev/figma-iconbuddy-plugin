import type { Collection } from "../../types/icon"
import IconDismiss from "../../icons/mage/multiply.svg?react"
import IconSlot from "../../icons/IconSlot"

type LibraryFiltersProps = {
  collections: Collection[]
  selectedKey: string | null
  onSelect: (key: string | null) => void
}

export default function LibraryFilters({
  collections,
  selectedKey,
  onSelect
}: LibraryFiltersProps) {
  if (!selectedKey) return null

  const selected = collections.find((c) => c.key === selectedKey)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-neutral-500">Library</span>
      <button
        type="button"
        onClick={() => onSelect(null)}
        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs text-neutral-200 hover:bg-white/15"
      >
        {selected?.name ?? selectedKey}
        <IconSlot icon={IconDismiss} size={14} className="text-neutral-400" />
      </button>
    </div>
  )
}
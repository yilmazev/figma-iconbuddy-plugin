import IconSearch from "../../icons/mage/search.svg?react"
import IconSlot from "../../icons/IconSlot"

type SearchBarProps = {
  value: string
  onChange: (value: string) => void
  onCommit?: () => void
  placeholder?: string
}

export default function SearchBar({
  value,
  onChange,
  onCommit,
  placeholder
}: SearchBarProps) {
  const commit = () => {
    onCommit?.()
  }

  return (
    <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-neutral-400">
      <IconSlot icon={IconSearch} size={18} className="opacity-80" />
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onInput={(e) => onChange(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            commit()
          }
        }}
        placeholder={placeholder ?? "Search icons…"}
        className="min-w-0 flex-1 bg-transparent text-sm text-neutral-100 outline-none placeholder:text-neutral-500"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
    </div>
  )
}
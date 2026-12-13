import IconEye from "../../icons/mage/eye.svg?react"
import IconEyeOff from "../../icons/mage/eye-off.svg?react"
import IconSlot from "../../icons/IconSlot"

type HideLibraryButtonProps = {
  hidden: boolean
  onToggle: () => void
  className?: string
}

export default function HideLibraryButton({
  hidden,
  onToggle,
  className = ""
}: HideLibraryButtonProps) {
  const label = hidden ? "Unhide library" : "Hide library"

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={hidden}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        onToggle()
      }}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/10 hover:text-neutral-200 ${hidden ? "bg-white/10 text-neutral-200" : ""
      } ${className}`}
    >
      <IconSlot icon={hidden ? IconEyeOff : IconEye} size={20} />
    </button>
  )
}
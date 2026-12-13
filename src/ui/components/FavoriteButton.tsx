import IconHeart from "../../icons/mage/heart.svg?react"
import IconHeartFill from "../../icons/mage/heart-fill.svg?react"
import IconSlot from "../../icons/IconSlot"

type FavoriteButtonProps = {
  active: boolean
  onToggle: () => void
  className?: string
}

export default function FavoriteButton({
  active,
  onToggle,
  className = ""
}: FavoriteButtonProps) {
  return (
    <button
      type="button"
      aria-label={active ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={active}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        onToggle()
      }}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/10 ${active ? "text-rose-400" : ""
      } ${className}`}
    >
      <IconSlot icon={active ? IconHeartFill : IconHeart} size={20} />
    </button>
  )
}
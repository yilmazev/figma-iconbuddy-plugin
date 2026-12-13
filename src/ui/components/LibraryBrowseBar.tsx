import FavoriteButton from "./FavoriteButton"
import HideLibraryButton from "./HideLibraryButton"

type LibraryBrowseBarProps = {
  collectionName: string
  libraryLoading?: boolean
  libraryLoadProgress?: { current: number; total: number } | null
  savedLocally?: boolean
  savedCount?: number
  favorited: boolean
  hidden: boolean
  onToggleFavorite: () => void
  onToggleHidden: () => void
}

export default function LibraryBrowseBar({
  collectionName,
  libraryLoading,
  libraryLoadProgress,
  savedLocally,
  savedCount,
  favorited,
  hidden,
  onToggleFavorite,
  onToggleHidden
}: LibraryBrowseBarProps) {
  const loadPercent =
    libraryLoadProgress && libraryLoadProgress.total > 0
      ? Math.round((libraryLoadProgress.current / libraryLoadProgress.total) * 100)
      : 0

  const subtitle = libraryLoading
    ? "Loading icons for browse & search…"
    : savedLocally
      ? `Saved on this device · ${savedCount?.toLocaleString() ?? "0"} icons`
      : "Opens fully in memory; saves locally when ready"

  return (
    <div className="space-y-2 rounded-2xl bg-white/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-1">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{collectionName}</p>
            <p className="text-xs text-neutral-500">{subtitle}</p>
          </div>
          <div className="flex shrink-0 items-center">
            <FavoriteButton active={favorited} onToggle={onToggleFavorite} />
            <HideLibraryButton hidden={hidden} onToggle={onToggleHidden} />
          </div>
        </div>
      </div>
      {libraryLoading && libraryLoadProgress && libraryLoadProgress.total > 0 && (
        <div className="space-y-1">
          <div className="h-1 overflow-hidden rounded-full bg-black/30">
            <div
              className="h-full rounded-full bg-white/70 transition-[width]"
              style={{ width: `${loadPercent}%` }}
            />
          </div>
          <p className="text-[10px] text-neutral-500">
            {libraryLoadProgress.current} / {libraryLoadProgress.total} SVGs
          </p>
        </div>
      )}
    </div>
  )
}
type LibraryBrowseBarProps = {
  libraryLoading?: boolean
  libraryLoadProgress?: { current: number; total: number } | null
  savedLocally?: boolean
  savedCount?: number
}

export default function LibraryBrowseBar({
  libraryLoading,
  libraryLoadProgress,
  savedLocally,
  savedCount
}: LibraryBrowseBarProps) {
  const loadPercent =
    libraryLoadProgress && libraryLoadProgress.total > 0
      ? Math.round((libraryLoadProgress.current / libraryLoadProgress.total) * 100)
      : 0

  const showProgress =
    libraryLoading && libraryLoadProgress && libraryLoadProgress.total > 0

  const showSaved =
    !libraryLoading &&
    savedLocally &&
    typeof savedCount === "number" &&
    savedCount > 0

  if (!showProgress && !showSaved) return null

  return (
    <div className="space-y-1 rounded-2xl bg-white/5 px-3 py-2">
      {showSaved && (
        <p className="text-center text-[11px] text-neutral-500">
          Saved locally · {savedCount.toLocaleString()} icons
        </p>
      )}
      {showProgress && (
        <>
          <div className="h-1 overflow-hidden rounded-full bg-black/30">
            <div
              className="h-full rounded-full bg-white/70 transition-[width]"
              style={{ width: `${loadPercent}%` }}
            />
          </div>
          <p className="text-center text-[10px] text-neutral-500">
            {libraryLoadProgress.current} / {libraryLoadProgress.total} SVGs
          </p>
        </>
      )}
    </div>
  )
}
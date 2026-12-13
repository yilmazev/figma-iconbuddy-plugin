import type { DownloadProgress } from "../../types/icon"
import FavoriteButton from "./FavoriteButton"
import HideLibraryButton from "./HideLibraryButton"
import IconDownload from "../../icons/mage/download.svg?react"
import IconSlot from "../../icons/IconSlot"

type LibraryDownloadBarProps = {
  collectionName: string
  offlineReady: boolean
  offlineCount?: number
  downloading: boolean
  progress: DownloadProgress | null
  libraryLoading?: boolean
  libraryLoadProgress?: { current: number; total: number } | null
  offlineStorageAvailable?: boolean
  favorited: boolean
  hidden: boolean
  onToggleFavorite: () => void
  onToggleHidden: () => void
  onDownload: () => void
}

export default function LibraryDownloadBar({
  collectionName,
  offlineReady,
  offlineCount,
  downloading,
  progress,
  libraryLoading,
  libraryLoadProgress,
  offlineStorageAvailable = true,
  favorited,
  hidden,
  onToggleFavorite,
  onToggleHidden,
  onDownload
}: LibraryDownloadBarProps) {
  const downloadPercent =
    progress && progress.total > 0
      ? Math.round((progress.current / progress.total) * 100)
      : 0

  const loadPercent =
    libraryLoadProgress && libraryLoadProgress.total > 0
      ? Math.round((libraryLoadProgress.current / libraryLoadProgress.total) * 100)
      : 0

  const subtitle = libraryLoading
    ? "Loading icons for browse & search…"
    : offlineReady
      ? `Offline · ${offlineCount?.toLocaleString() ?? "0"} icons`
      : offlineStorageAvailable
        ? "Not downloaded yet"
        : "Offline save unavailable in this Figma context"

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
        {offlineStorageAvailable && (
          <button
            type="button"
            disabled={downloading || libraryLoading}
            onClick={onDownload}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-neutral-200 disabled:opacity-50"
          >
            <IconSlot icon={IconDownload} size={16} className="text-stone-800" />
            {downloading ? "Downloading…" : offlineReady ? "Redownload" : "Download"}
          </button>
        )}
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
      {downloading && progress && (
        <div className="space-y-1">
          <div className="h-1 overflow-hidden rounded-full bg-black/30">
            <div
              className="h-full rounded-full bg-white/70 transition-[width]"
              style={{ width: progress.phase === "listing" ? "8%" : `${downloadPercent}%` }}
            />
          </div>
          <p className="text-[10px] text-neutral-500">
            {progress.phase === "listing"
              ? "Fetching icon list…"
              : `${progress.current} / ${progress.total}`}
          </p>
        </div>
      )}
    </div>
  )
}
import { useEffect, useRef, useState } from "react"
import type { Collection, IconHit } from "../../types/icon"
import { previewCollectionWithFallback } from "../../lib/iconData"
import { iconPreviewSrc } from "../../lib/iconPreview"
import { isCollectionDownloaded } from "../../lib/offline/storage"
import FavoriteButton from "./FavoriteButton"
import HideLibraryButton from "./HideLibraryButton"

type LibraryCardProps = {
  collection: Collection
  selected: boolean
  favorited: boolean
  hidden: boolean
  savedOnDevice?: boolean
  onToggleFavorite: (key: string) => void
  onToggleHidden: (key: string) => void
  onSelectCollection: (key: string) => void
  onSelectIcon: (hit: IconHit) => void
}

export default function LibraryCard({
  collection,
  selected,
  favorited,
  hidden,
  savedOnDevice,
  onToggleFavorite,
  onToggleHidden,
  onSelectCollection,
  onSelectIcon
}: LibraryCardProps) {
  const rootRef = useRef<HTMLButtonElement>(null)
  const [previews, setPreviews] = useState<IconHit[]>([])
  const [loaded, setLoaded] = useState(false)
  const [offline, setOffline] = useState(savedOnDevice ?? false)

  useEffect(() => {
    if (savedOnDevice !== undefined) {
      setOffline(savedOnDevice)
    }
  }, [savedOnDevice])

  useEffect(() => {
    const el = rootRef.current
    if (!el || loaded) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        observer.disconnect()
        setLoaded(true)
        if (savedOnDevice === undefined) {
          void isCollectionDownloaded(collection.key).then(setOffline)
        }
        previewCollectionWithFallback(collection.key, 8)
          .then((result) => setPreviews(result.hits))
          .catch(() => setPreviews([]))
      },
      { rootMargin: "80px" }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [collection.key, loaded, savedOnDevice])

  return (
    <div
      className={`rounded-2xl p-3 ${selected ? "bg-white/10" : "bg-white/[0.04]"
        }`}
    >
      <div className="mb-2.5 flex items-start gap-1">
        <button
          ref={rootRef}
          type="button"
          onClick={() => onSelectCollection(collection.key)}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-medium text-white">{collection.name}</span>
            {offline && (
              <span className="shrink-0 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                Downloaded
              </span>
            )}
          </div>
          <span className="mt-0.5 block text-xs text-neutral-500">
            {collection.total.toLocaleString()}
          </span>
        </button>
        <div className="flex shrink-0 items-center">
          <FavoriteButton
            active={favorited}
            onToggle={() => onToggleFavorite(collection.key)}
          />
          <HideLibraryButton
            hidden={hidden}
            onToggle={() => onToggleHidden(collection.key)}
          />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {previews.map((hit) => (
          <button
            key={`${hit.collectionId}-${hit.slug}`}
            type="button"
            title={hit.title}
            onClick={(e) => {
              e.stopPropagation()
              onSelectIcon(hit)
            }}
            className="flex aspect-square items-center justify-center rounded-lg bg-black/20 hover:bg-white/10"
          >
            <img
              src={iconPreviewSrc(hit)}
              alt={hit.title}
              width={22}
              height={22}
              loading="lazy"
              className="icon-preview-light"
            />
          </button>
        ))}
        {!loaded &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-lg bg-white/5" />
          ))}
      </div>
    </div>
  )
}
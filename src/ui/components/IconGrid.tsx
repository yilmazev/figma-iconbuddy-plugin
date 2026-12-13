import { useEffect, useRef, type RefObject } from "react"
import type { IconHit } from "../../types/icon"
import { iconPreviewSrc } from "../../lib/iconPreview"

type IconGridProps = {
  hits: IconHit[]
  loading?: boolean
  loadingMessage?: string
  emptyMessage?: string
  onSelect: (hit: IconHit) => void
  onLoadMore?: () => void
  hasMore?: boolean
  loadingMore?: boolean
  scrollRootRef?: RefObject<HTMLElement | null>
}

export default function IconGrid({
  hits,
  loading,
  loadingMessage = "Searching…",
  emptyMessage,
  onSelect,
  onLoadMore,
  hasMore,
  loadingMore,
  scrollRootRef
}: IconGridProps) {
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hasMore || !onLoadMore || loading || loadingMore) return

    const sentinel = sentinelRef.current
    const root = scrollRootRef?.current ?? null
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          onLoadMore()
        }
      },
      { root, rootMargin: "240px 0px", threshold: 0 }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, onLoadMore, loading, loadingMore, scrollRootRef, hits.length])

  if (loading) {
    return <p className="py-6 text-center text-sm text-neutral-500">{loadingMessage}</p>
  }

  if (hits.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-neutral-500">
        {emptyMessage ?? "No icons found"}
      </p>
    )
  }

  return (
    <div className="space-y-2 pb-2">
      <div className="grid grid-cols-6 gap-2">
        {hits.map((hit) => (
          <button
            key={`${hit.collectionId}-${hit.slug}`}
            type="button"
            title={`${hit.title} (${hit.collection})`}
            onClick={() => onSelect(hit)}
            className="flex aspect-square items-center justify-center rounded-xl bg-white/5 hover:bg-white/10"
          >
            <img
              src={iconPreviewSrc(hit)}
              alt={hit.title}
              width={28}
              height={28}
              loading="lazy"
              className="icon-preview-light opacity-95"
            />
          </button>
        ))}
      </div>
      {hasMore && (
        <div ref={sentinelRef} className="flex min-h-8 items-center justify-center py-2">
          {loadingMore && (
            <span className="text-xs text-neutral-500">Loading…</span>
          )}
        </div>
      )}
    </div>
  )
}
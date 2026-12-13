import type { IconHit, SearchResult } from "../types/icon"
import { fetchAllCollectionIconsFromAlgolia } from "./algoliaListCollection"
import { svgUrl } from "./iconUrl"
import { matchesIconQuery, paginateIconHits } from "./offline/search"
import { getIconsForCollection, isCollectionDownloaded } from "./offline/storage"

const SVG_CONCURRENCY = 10

const collectionIconCache = new Map<string, IconHit[]>()
const sessionSvgCache = new Map<string, IconHit[]>()

export function clearCollectionIconCache(collectionId: string): void {
  collectionIconCache.delete(collectionId)
  sessionSvgCache.delete(collectionId)
}

export function getSessionLibraryIcons(collectionId: string): IconHit[] | undefined {
  return sessionSvgCache.get(collectionId)
}

export function setSessionLibraryIcons(collectionId: string, icons: IconHit[]): void {
  sessionSvgCache.set(collectionId, icons)
  collectionIconCache.set(collectionId, icons)
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let nextIndex = 0

  async function run(): Promise<void> {
    while (nextIndex < items.length) {
      const i = nextIndex++
      results[i] = await worker(items[i], i)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => run())
  )
  return results
}

export async function fetchAllCollectionIcons(
  collectionId: string,
  options?: {
    signal?: AbortSignal
    onListingProgress?: (loaded: number, expected?: number) => void
  }
): Promise<IconHit[]> {
  const cached = collectionIconCache.get(collectionId)
  if (cached) return cached

  if (await isCollectionDownloaded(collectionId)) {
    const icons = await getIconsForCollection(collectionId)
    collectionIconCache.set(collectionId, icons)
    return icons
  }

  const all = await fetchAllCollectionIconsFromAlgolia({
    collectionId,
    signal: options?.signal,
    onListingProgress: options?.onListingProgress
  })
  collectionIconCache.set(collectionId, all)
  return all
}

async function fetchSvgText(collectionId: string, slug: string): Promise<string> {
  const res = await fetch(svgUrl(collectionId, slug))
  if (!res.ok) throw new Error(`SVG ${res.status}`)
  return res.text()
}

export type LibraryLoadProgress = {
  phase: "listing" | "fetching"
  current: number
  total: number
}

export async function loadLibrarySessionWithSvgs(options: {
  collectionId: string
  signal?: AbortSignal
  onProgress?: (update: LibraryLoadProgress) => void
}): Promise<IconHit[]> {
  const { collectionId, signal, onProgress } = options
  const existing = sessionSvgCache.get(collectionId)
  if (existing?.length && existing.every((h) => h.svgContent)) {
    return existing
  }

  const listed = await fetchAllCollectionIcons(collectionId, {
    signal,
    onListingProgress: (loaded, expected) =>
      onProgress?.({
        phase: "listing",
        current: loaded,
        total: expected ?? loaded
      })
  })
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")

  if (listed.length > 0 && listed.every((hit) => Boolean(hit.svgContent))) {
    sessionSvgCache.set(collectionId, listed)
    onProgress?.({ phase: "fetching", current: listed.length, total: listed.length })
    return listed
  }

  const total = listed.length
  onProgress?.({ phase: "fetching", current: 0, total })

  let done = 0
  const withSvg = await mapPool(listed, SVG_CONCURRENCY, async (hit) => {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
    if (hit.svgContent) {
      done++
      onProgress?.({ phase: "fetching", current: done, total })
      return hit
    }
    const svgContent = await fetchSvgText(hit.collectionId, hit.slug)
    done++
    onProgress?.({ phase: "fetching", current: done, total })
    return { ...hit, svgContent }
  })

  sessionSvgCache.set(collectionId, withSvg)
  return withSvg
}

export function queryLibrarySession(options: {
  icons: IconHit[]
  query: string
  page?: number
  hitsPerPage?: number
}): SearchResult {
  const { icons, query, page = 0, hitsPerPage = 48 } = options
  const q = query.trim()
  const pool = q ? icons.filter((hit) => matchesIconQuery(hit, query)) : icons
  const sorted = [...pool].sort((a, b) => a.title.localeCompare(b.title, "en"))
  return { ...paginateIconHits(sorted, page, hitsPerPage), source: "online" }
}
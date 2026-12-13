import type { DownloadProgress, StoredIconRecord } from "../../types/icon"
import { clearCollectionIconCache, fetchAllCollectionIcons } from "../localIconSearch"
import { isIndexedDbAvailable } from "./db"
import { svgUrl } from "../iconUrl"
import { iconRecordId } from "./db"
import { clearCollectionOffline, saveCollectionMeta, saveIconRecord } from "./storage"

const SVG_CONCURRENCY = 10

async function fetchSvgText(collectionId: string, slug: string): Promise<string> {
  const res = await fetch(svgUrl(collectionId, slug))
  if (!res.ok) {
    throw new Error(`SVG ${res.status}`)
  }
  return res.text()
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

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, () => run())
  await Promise.all(runners)
  return results
}

export async function downloadCollectionOffline(options: {
  collectionId: string
  collectionName: string
  onProgress?: (progress: DownloadProgress) => void
  signal?: AbortSignal
}): Promise<number> {
  const { collectionId, collectionName, onProgress, signal } = options

  if (!isIndexedDbAvailable()) {
    throw new Error("Offline storage is not available in this Figma context")
  }

  await clearCollectionOffline(collectionId)
  clearCollectionIconCache(collectionId)

  onProgress?.({ phase: "listing", current: 0, total: 0 })
  const hits = await fetchAllCollectionIcons(collectionId, {
    signal,
    onListingProgress: (loaded, expected) =>
      onProgress?.({ phase: "listing", current: loaded, total: expected ?? loaded })
  })
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")

  const total = hits.length
  onProgress?.({ phase: "fetching", current: 0, total })

  let done = 0
  await mapPool(hits, SVG_CONCURRENCY, async (hit) => {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
    const svgContent = await fetchSvgText(hit.collectionId, hit.slug)
    const record: StoredIconRecord = {
      id: iconRecordId(hit.collectionId, hit.slug),
      collectionId: hit.collectionId,
      slug: hit.slug,
      title: hit.title,
      collection: hit.collection,
      svgContent
    }
    await saveIconRecord(record)
    done++
    onProgress?.({ phase: "fetching", current: done, total })
  })

  await saveCollectionMeta({
    collectionId,
    name: collectionName,
    iconCount: total,
    downloadedAt: Date.now()
  })

  return total
}
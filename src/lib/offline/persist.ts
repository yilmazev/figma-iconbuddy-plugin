import { markDownloadedLibrary } from "../downloadedLibraries"
import type { IconHit, StoredIconRecord } from "../../types/icon"
import { iconRecordId, isIndexedDbAvailable } from "./db"
import { clearCollectionOffline, saveCollectionMeta, saveIconRecord } from "./storage"

const SAVE_CONCURRENCY = 8

async function mapPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let next = 0
  async function run(): Promise<void> {
    while (next < items.length) {
      const i = next++
      await worker(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run()))
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
}

export async function persistCollectionToOffline(options: {
  collectionId: string
  collectionName: string
  icons: IconHit[]
  signal?: AbortSignal
  onProgress?: (current: number, total: number) => void
}): Promise<number> {
  const { collectionId, collectionName, icons, signal, onProgress } = options
  if (!isIndexedDbAvailable()) return 0

  const ready = icons.filter((hit): hit is IconHit & { svgContent: string } =>
    Boolean(hit.svgContent)
  )
  if (ready.length === 0) return 0

  throwIfAborted(signal)
  await clearCollectionOffline(collectionId)

  let done = 0
  onProgress?.(0, ready.length)
  await mapPool(ready, SAVE_CONCURRENCY, async (hit) => {
    throwIfAborted(signal)
    const record: StoredIconRecord = {
      id: iconRecordId(hit.collectionId, hit.slug),
      collectionId: hit.collectionId,
      slug: hit.slug,
      title: hit.title,
      collection: hit.collection,
      svgContent: hit.svgContent
    }
    await saveIconRecord(record)
    done++
    onProgress?.(done, ready.length)
  })

  await saveCollectionMeta({
    collectionId,
    name: collectionName,
    iconCount: ready.length,
    downloadedAt: Date.now()
  })

  markDownloadedLibrary(collectionId)

  return ready.length
}
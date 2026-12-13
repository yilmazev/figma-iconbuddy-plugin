import collectionsData from "../data/collections.json"
import type { IconHit } from "../types/icon"
import {
  fetchCollectionListingMeta,
  runCollectionListSearch
} from "./algolia"

const LIST_PAGE_SIZE = 200
const SHARD_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789-".split("")
const SHARD_CONCURRENCY = 6

type ListingShard = {
  filters: string
  query: string
}

function collectionFilter(collectionId: string): string {
  return `collectionId:${collectionId}`
}

function categoryFilter(collectionId: string, category: string): string {
  const escaped = category.replace(/"/g, '\\"')
  return `${collectionFilter(collectionId)} AND categories:"${escaped}"`
}

function expectedIconTotal(collectionId: string): number | undefined {
  return collectionsData.find((c) => c.key === collectionId)?.total
}

function hitKey(hit: IconHit): string {
  return `${hit.collectionId}:${hit.slug}`
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
}

async function paginateShard(
  shard: ListingShard,
  signal?: AbortSignal
): Promise<IconHit[]> {
  const all: IconHit[] = []
  const first = await runCollectionListSearch({
    ...shard,
    page: 0,
    hitsPerPage: LIST_PAGE_SIZE
  })
  throwIfAborted(signal)
  all.push(...first.hits)
  for (let page = 1; page < first.nbPages; page++) {
    throwIfAborted(signal)
    const next = await runCollectionListSearch({
      ...shard,
      page,
      hitsPerPage: LIST_PAGE_SIZE
    })
    all.push(...next.hits)
  }
  return all
}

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

export async function fetchAllCollectionIconsFromAlgolia(options: {
  collectionId: string
  signal?: AbortSignal
  onListingProgress?: (loaded: number, expected?: number) => void
}): Promise<IconHit[]> {
  const { collectionId, signal, onListingProgress } = options

  throwIfAborted(signal)
  const meta = await fetchCollectionListingMeta(collectionId)
  const expected = expectedIconTotal(collectionId) ?? meta.nbHits

  onListingProgress?.(0, expected)

  const byKey = new Map<string, IconHit>()

  const absorb = (hits: IconHit[]) => {
    for (const hit of hits) {
      byKey.set(hitKey(hit), hit)
    }
    onListingProgress?.(byKey.size, expected)
  }

  if (meta.nbHits <= 1000) {
    absorb(await paginateShard({ filters: collectionFilter(collectionId), query: "" }, signal))
    return [...byKey.values()].sort((a, b) => a.title.localeCompare(b.title, "en"))
  }

  const shards: ListingShard[] = [{ filters: collectionFilter(collectionId), query: "" }]

  if (meta.categories.length === 0) {
    for (const ch of SHARD_CHARS) {
      shards.push({ filters: collectionFilter(collectionId), query: ch })
    }
  } else {
    for (const category of meta.categories) {
      throwIfAborted(signal)
      const filters = categoryFilter(collectionId, category)
      const count = await fetchCollectionListingMeta(collectionId, filters)
      if (count.nbHits <= 1000) {
        shards.push({ filters, query: "" })
      } else {
        for (const ch of SHARD_CHARS) {
          shards.push({ filters, query: ch })
        }
      }
    }
  }

  await mapPool(shards, SHARD_CONCURRENCY, async (shard) => {
    absorb(await paginateShard(shard, signal))
  })

  throwIfAborted(signal)
  return [...byKey.values()].sort((a, b) => a.title.localeCompare(b.title, "en"))
}
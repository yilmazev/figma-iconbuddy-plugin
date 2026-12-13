import collectionsData from "../data/collections.json"
import type { IconHit } from "../types/icon"

const ORIGIN = "https://iconbuddy.com"
const PAGE_FETCH_CONCURRENCY = 4

export function collectionListingUrl(collectionId: string, page: number): string {
  if (page <= 1) return `${ORIGIN}/${encodeURIComponent(collectionId)}`
  return `${ORIGIN}/${encodeURIComponent(collectionId)}/page/${page}`
}

export function expectedIconTotal(collectionId: string): number | undefined {
  const row = collectionsData.find((c) => c.key === collectionId)
  return row?.total
}

export function parseIconsFromListingHtml(
  collectionId: string,
  html: string
): { slug: string; title: string }[] {
  const slugRe = new RegExp(
    `href="/${escapeRegExp(collectionId)}/([a-z0-9][a-z0-9-]*)"`,
    "g"
  )
  const ariaRe = /Open ([^"]+) icon details/g
  const slugs: string[] = []
  const titles: string[] = []
  let match: RegExpExecArray | null

  while ((match = slugRe.exec(html)) !== null) {
    slugs.push(match[1])
  }
  while ((match = ariaRe.exec(html)) !== null) {
    titles.push(match[1])
  }

  const uniqueSlugs: string[] = []
  const seenSlugs = new Set<string>()
  for (const slug of slugs) {
    if (seenSlugs.has(slug)) continue
    seenSlugs.add(slug)
    uniqueSlugs.push(slug)
  }

  return uniqueSlugs.map((slug, index) => ({
    slug,
    title: titles[index] ?? slug
  }))
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function collectionDisplayName(collectionId: string): string {
  return collectionsData.find((c) => c.key === collectionId)?.name ?? collectionId
}

async function fetchListingPage(
  collectionId: string,
  page: number,
  signal?: AbortSignal
): Promise<{ page: number; icons: { slug: string; title: string }[] } | null> {
  const url = collectionListingUrl(collectionId, page)
  const res = await fetch(url, { signal, credentials: "omit" })
  if (res.status === 404) return null
  if (!res.ok) {
    throw new Error(`IconBuddy page ${page}: HTTP ${res.status}`)
  }
  const html = await res.text()
  const icons = parseIconsFromListingHtml(collectionId, html)
  if (icons.length === 0) return null
  return { page, icons }
}

async function discoverLastPage(collectionId: string, signal?: AbortSignal): Promise<number> {
  let low = 1
  let high = 2

  while (true) {
    const probe = await fetchListingPage(collectionId, high, signal)
    if (probe) {
      low = high
      high *= 2
      if (high > 512) break
      continue
    }
    break
  }

  let left = low
  let right = high
  while (left < right) {
    const mid = Math.ceil((left + right) / 2)
    const probe = await fetchListingPage(collectionId, mid, signal)
    if (probe) left = mid
    else right = mid - 1
  }
  return left
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  async function run(): Promise<void> {
    while (next < items.length) {
      const i = next++
      results[i] = await worker(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run()))
  return results
}

export async function fetchAllCollectionIconsFromIconBuddy(options: {
  collectionId: string
  signal?: AbortSignal
  onListingProgress?: (loaded: number, expected?: number) => void
}): Promise<IconHit[]> {
  const { collectionId, signal, onListingProgress } = options
  const expected = expectedIconTotal(collectionId)
  const collection = collectionDisplayName(collectionId)

  onListingProgress?.(0, expected)

  const lastPage = await discoverLastPage(collectionId, signal)
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")

  const pageNumbers = Array.from({ length: lastPage }, (_, i) => i + 1)
  let listedSoFar = 0
  const pages = await mapPool(pageNumbers, PAGE_FETCH_CONCURRENCY, async (page) => {
    const result = await fetchListingPage(collectionId, page, signal)
    if (!result) {
      throw new Error(`IconBuddy listing page ${page} returned no icons`)
    }
    listedSoFar += result.icons.length
    onListingProgress?.(listedSoFar, expected)
    return result
  })

  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")

  const bySlug = new Map<string, IconHit>()
  for (const chunk of pages.sort((a, b) => a.page - b.page)) {
    for (const icon of chunk.icons) {
      if (!bySlug.has(icon.slug)) {
        bySlug.set(icon.slug, {
          title: icon.title,
          slug: icon.slug,
          collection,
          collectionId
        })
      }
    }
  }

  const hits = [...bySlug.values()].sort((a, b) => a.title.localeCompare(b.title, "en"))
  onListingProgress?.(hits.length, hits.length)
  return hits
}
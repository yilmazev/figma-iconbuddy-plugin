import type { IconHit, SearchResult } from "../../types/icon"
import { compileSearchQuery, textMatchesSearch } from "../searchText"
import { getAllStoredIcons, getIconsForCollection } from "./storage"

const PAGE_SIZE = 48

export function matchesIconQuery (hit: IconHit, query: string): boolean {
  const hay = `${hit.title} ${hit.slug} ${hit.collection}`
  return textMatchesSearch(hay, compileSearchQuery(query))
}

export function paginateIconHits (items: IconHit[], page: number, hitsPerPage: number): SearchResult {
  const nbHits = items.length
  const nbPages = Math.max(1, Math.ceil(nbHits / hitsPerPage))
  const safePage = Math.min(Math.max(0, page), nbPages - 1)
  const start = safePage * hitsPerPage
  const hits = items.slice(start, start + hitsPerPage)
  return {
    hits,
    nbHits,
    page: safePage,
    nbPages,
    source: "offline"
  }
}

export async function offlineBrowseCollection (options: {
  collectionId: string
  page?: number
  hitsPerPage?: number
}): Promise<SearchResult> {
  const { collectionId, page = 0, hitsPerPage = PAGE_SIZE } = options
  const icons = await getIconsForCollection(collectionId)
  icons.sort((a, b) => a.title.localeCompare(b.title, "en"))
  return paginateIconHits(icons, page, hitsPerPage)
}

export async function offlineSearchIcons (options: {
  query: string
  collectionIds?: string[]
  page?: number
  hitsPerPage?: number
}): Promise<SearchResult> {
  const { query, collectionIds, page = 0, hitsPerPage = PAGE_SIZE } = options

  let pool: IconHit[]
  if (collectionIds?.length === 1) {
    pool = await getIconsForCollection(collectionIds[0])
  } else if (collectionIds && collectionIds.length > 1) {
    const parts = await Promise.all(collectionIds.map((id) => getIconsForCollection(id)))
    pool = parts.flat()
  } else {
    pool = await getAllStoredIcons()
  }

  const filtered = pool.filter((hit) => matchesIconQuery(hit, query))
  filtered.sort((a, b) => a.title.localeCompare(b.title, "en"))
  return paginateIconHits(filtered, page, hitsPerPage)
}
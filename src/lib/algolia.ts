import { liteClient } from "algoliasearch/lite"
import type { IconHit, SearchResult } from "../types/icon"
import { recordSearch } from "./searchUsage"

const APP_ID = "B0ACZYR9N7"
const SEARCH_KEY = "86274c5faf63766cd4827e4389768ab1"
const INDEX_NAME = "icons"
const HITS_PER_PAGE = 48

const client = liteClient(APP_ID, SEARCH_KEY)

function buildFilters(collectionIds?: string[]): string | undefined {
  if (!collectionIds || collectionIds.length === 0) return undefined
  return collectionIds.map((id) => `collectionId:${id}`).join(" OR ")
}

function mapHit(raw: Record<string, unknown>): IconHit {
  return {
    title: String(raw.title ?? raw.slug ?? ""),
    slug: String(raw.slug ?? ""),
    collection: String(raw.collection ?? ""),
    collectionId: String(raw.collectionId ?? ""),
    svg: typeof raw.svg === "string" ? raw.svg : undefined
  }
}

async function runIndexSearch(options: {
  query: string
  page: number
  hitsPerPage: number
  filters?: string
}): Promise<SearchResult> {
  const { query, page, hitsPerPage, filters } = options

  const { results } = await client.searchForHits<Record<string, unknown>>({
    requests: [
      {
        indexName: INDEX_NAME,
        query,
        hitsPerPage,
        page,
        ...(filters ? { filters } : {})
      }
    ]
  })

  const result = results[0]
  if (!result) {
    return { hits: [], nbHits: 0, page: 0, nbPages: 0 }
  }

  return {
    hits: (result.hits ?? []).map(mapHit),
    nbHits: result.nbHits ?? 0,
    page: result.page ?? 0,
    nbPages: result.nbPages ?? 0
  }
}

export async function searchIcons(options: {
  query: string
  collectionIds?: string[]
  page?: number
  hitsPerPage?: number
  recordUsage?: boolean
}): Promise<SearchResult> {
  const { query, collectionIds, page = 0, hitsPerPage = HITS_PER_PAGE, recordUsage = true } = options
  const q = query.trim()

  if (recordUsage && q) {
    recordSearch(q)
  }

  return runIndexSearch({
    query: q,
    page,
    hitsPerPage,
    filters: buildFilters(collectionIds)
  })
}

export async function browseCollectionIcons(options: {
  collectionId: string
  page?: number
  hitsPerPage?: number
}): Promise<SearchResult> {
  const { collectionId, page = 0, hitsPerPage = 8 } = options
  return runIndexSearch({
    query: "",
    page,
    hitsPerPage,
    filters: `collectionId:${collectionId}`
  })
}

export async function runCollectionListSearch(options: {
  filters: string
  query: string
  page: number
  hitsPerPage: number
}): Promise<SearchResult> {
  const { filters, query, page, hitsPerPage } = options
  return runIndexSearch({ query, page, hitsPerPage, filters })
}

export async function fetchCollectionListingMeta(
  collectionId: string,
  filtersOverride?: string
): Promise<{ nbHits: number; categories: string[] }> {
  const filters = filtersOverride ?? `collectionId:${collectionId}`

  const { results } = await client.searchForHits<Record<string, unknown>>({
    requests: [
      {
        indexName: INDEX_NAME,
        query: "",
        hitsPerPage: 0,
        filters,
        ...(filtersOverride
          ? {}
          : { facets: ["categories"], maxValuesPerFacet: 1000 })
      }
    ]
  })

  const result = results[0]
  const facetCategories = result?.facets?.categories as Record<string, number> | undefined
  const categories = facetCategories ? Object.keys(facetCategories) : []

  return {
    nbHits: result?.nbHits ?? 0,
    categories: filtersOverride ? [] : categories
  }
}
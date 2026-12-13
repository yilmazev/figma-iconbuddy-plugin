import type { SearchResult } from "../types/icon"
import { browseCollectionIcons, searchIcons } from "./algolia"
import { offlineBrowseCollection, offlineSearchIcons } from "./offline/search"
import {
  getIconsForCollection,
  isCollectionDownloaded,
  listDownloadedCollectionIds
} from "./offline/storage"

async function withOfflineBrowseFallback(
  online: () => Promise<SearchResult>,
  offline: () => Promise<SearchResult>,
  collectionId: string
): Promise<SearchResult> {
  try {
    const result = await online()
    return { ...result, source: "online" }
  } catch (error) {
    console.warn("online browse failed, trying offline", error)
    const hasOffline = await isCollectionDownloaded(collectionId)
    if (!hasOffline) throw error
    return offline()
  }
}

async function withOfflineSearchFallback(
  online: () => Promise<SearchResult>,
  offline: () => Promise<SearchResult>
): Promise<SearchResult> {
  try {
    const result = await online()
    return { ...result, source: "online" }
  } catch (error) {
    console.warn("online search failed, trying offline", error)
    const downloaded = await listDownloadedCollectionIds()
    if (downloaded.length === 0) throw error
    return offline()
  }
}

export async function browseCollectionWithFallback(options: {
  collectionId: string
  page?: number
  hitsPerPage?: number
}): Promise<SearchResult> {
  const { collectionId, page = 0, hitsPerPage = 48 } = options
  return withOfflineBrowseFallback(
    () => browseCollectionIcons({ collectionId, page, hitsPerPage }),
    () => offlineBrowseCollection({ collectionId, page, hitsPerPage }),
    collectionId
  )
}

export async function searchIconsWithFallback(options: {
  query: string
  collectionIds?: string[]
  page?: number
  hitsPerPage?: number
  recordUsage?: boolean
}): Promise<SearchResult> {
  const { query, collectionIds, page = 0, hitsPerPage, recordUsage = true } = options
  return withOfflineSearchFallback(
    () => searchIcons({ query, collectionIds, page, hitsPerPage, recordUsage }),
    () => offlineSearchIcons({ query, collectionIds, page, hitsPerPage })
  )
}

export async function previewCollectionWithFallback(
  collectionId: string,
  hitsPerPage = 8
): Promise<SearchResult> {
  return withOfflineBrowseFallback(
    () => browseCollectionIcons({ collectionId, page: 0, hitsPerPage }),
    () => offlineBrowseCollection({ collectionId, page: 0, hitsPerPage }),
    collectionId
  )
}

export async function offlinePreviewOrEmpty(collectionId: string): Promise<SearchResult> {
  const icons = await getIconsForCollection(collectionId)
  if (icons.length === 0) {
    return { hits: [], nbHits: 0, page: 0, nbPages: 0, source: "offline" }
  }
  return offlineBrowseCollection({ collectionId, page: 0, hitsPerPage: 8 })
}
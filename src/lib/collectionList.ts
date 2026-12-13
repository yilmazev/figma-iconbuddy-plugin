import type { Collection } from "../types/icon"
import { compileSearchQuery, scoreSearchMatch, textMatchesSearch } from "./searchText"

export type LibrarySort = "recommended" | "az" | "za"
export type LibraryBrowseView = "default" | "favorites" | "hidden" | "downloaded"
export type GlobalSearchMode = "icons" | "libraries"

export function buildRecommendedOrderMap(collections: Collection[]): Map<string, number> {
  return new Map(collections.map((c, index) => [c.key, index]))
}

export function sortCollections(
  items: Collection[],
  sort: LibrarySort,
  recommendedOrderMap: Map<string, number>
): Collection[] {
  const copy = [...items]
  if (sort === "recommended") {
    copy.sort(
      (a, b) =>
        (recommendedOrderMap.get(a.key) ?? 9999) - (recommendedOrderMap.get(b.key) ?? 9999)
    )
  } else if (sort === "az") {
    copy.sort((a, b) => a.name.localeCompare(b.name, "en"))
  } else {
    copy.sort((a, b) => b.name.localeCompare(a.name, "en"))
  }
  return copy
}

export function partitionLibraryBrowse(options: {
  collections: Collection[]
  favoriteKeys: string[]
  hiddenKeys: string[]
  downloadedKeys: string[]
  browseView: LibraryBrowseView
  sort: LibrarySort
  recommendedOrderMap: Map<string, number>
}): { favorites: Collection[]; downloaded: Collection[]; libraries: Collection[]; singleTitle?: string } {
  const { collections, favoriteKeys, hiddenKeys, downloadedKeys, browseView, sort, recommendedOrderMap } =
    options
  const favoriteSet = new Set(favoriteKeys)
  const hiddenSet = new Set(hiddenKeys)
  const downloadedSet = new Set(downloadedKeys)

  if (browseView === "downloaded") {
    const items = collections
      .filter((c) => downloadedSet.has(c.key))
      .sort(
        (a, b) => downloadedKeys.indexOf(a.key) - downloadedKeys.indexOf(b.key)
      )
    return {
      favorites: items,
      downloaded: [],
      libraries: [],
      singleTitle: "Downloaded"
    }
  }

  if (browseView === "favorites") {
    const items = collections.filter((c) => favoriteSet.has(c.key))
    return {
      favorites: sortCollections(items, sort, recommendedOrderMap),
      downloaded: [],
      libraries: [],
      singleTitle: "My favorites"
    }
  }

  if (browseView === "hidden") {
    const items = collections.filter((c) => hiddenSet.has(c.key))
    return {
      favorites: sortCollections(items, sort, recommendedOrderMap),
      downloaded: [],
      libraries: [],
      singleTitle: "Hidden libraries"
    }
  }

  const visible = collections.filter((c) => !hiddenSet.has(c.key))
  const fav = visible.filter((c) => favoriteSet.has(c.key))
  const downloaded = visible
    .filter((c) => downloadedSet.has(c.key))
    .sort(
      (a, b) => downloadedKeys.indexOf(a.key) - downloadedKeys.indexOf(b.key)
    )
  const rest = visible.filter((c) => !favoriteSet.has(c.key) && !downloadedSet.has(c.key))

  return {
    favorites: sortCollections(fav, sort, recommendedOrderMap),
    downloaded,
    libraries: sortCollections(rest, sort, recommendedOrderMap)
  }
}

export function searchLibraries(
  collections: Collection[],
  query: string,
  options: {
    hiddenKeys: string[]
    favoriteKeys: string[]
    downloadedKeys: string[]
    browseView: LibraryBrowseView
  }
): Collection[] {
  const compiled = compileSearchQuery(query)
  if (!compiled.raw) return []

  const hiddenSet = new Set(options.hiddenKeys)
  const favoriteSet = new Set(options.favoriteKeys)
  const downloadedSet = new Set(options.downloadedKeys)

  let pool = collections
  if (options.browseView === "favorites") {
    pool = pool.filter((c) => favoriteSet.has(c.key))
  } else if (options.browseView === "hidden") {
    pool = pool.filter((c) => hiddenSet.has(c.key))
  } else if (options.browseView === "downloaded") {
    pool = pool.filter((c) => downloadedSet.has(c.key))
  } else {
    pool = pool.filter((c) => !hiddenSet.has(c.key))
  }

  return pool
    .filter((c) => {
      const hay = `${c.name} ${c.key.replace(/-/g, " ")}`
      return textMatchesSearch(hay, compiled)
    })
    .sort((a, b) => {
      const sa = scoreSearchMatch(`${a.name} ${a.key}`, compiled)
      const sb = scoreSearchMatch(`${b.name} ${b.key}`, compiled)
      if (sb !== sa) return sb - sa
      return a.name.localeCompare(b.name, "en")
    })
}

export function filterIconHits<T extends { collectionId: string }>(
  hits: T[],
  hiddenKeys: string[]
): T[] {
  if (hiddenKeys.length === 0) return hits
  const hiddenSet = new Set(hiddenKeys)
  return hits.filter((h) => !hiddenSet.has(h.collectionId))
}
export type Collection = {
  key: string
  name: string
  total: number
}

export type IconHit = {
  title: string
  slug: string
  collection: string
  collectionId: string
  svg?: string
  svgContent?: string
}

export type SearchResult = {
  hits: IconHit[]
  nbHits: number
  page: number
  nbPages: number
  source?: "online" | "offline"
}

export type InsertIconPayload = {
  collectionId: string
  slug: string
  title: string
  svgContent?: string
}

export type StoredIconRecord = {
  id: string
  collectionId: string
  slug: string
  title: string
  collection: string
  svgContent: string
}

export type OfflineCollectionMeta = {
  collectionId: string
  name: string
  iconCount: number
  downloadedAt: number
}

export type DownloadProgress = {
  phase: "listing" | "fetching"
  current: number
  total: number
}
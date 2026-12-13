import { readAllDownloadedLibraryKeys, unmarkDownloadedLibrary } from "../downloadedLibraries"
import type { IconHit, OfflineCollectionMeta, StoredIconRecord } from "../../types/icon"
import {
  IDB_STORES,
  iconRecordId,
  idbClearCollectionIcons,
  idbGet,
  idbGetAll,
  idbGetAllByIndex,
  idbPut,
  isIndexedDbAvailable
} from "./db"

function toHit(record: StoredIconRecord): IconHit {
  return {
    title: record.title,
    slug: record.slug,
    collection: record.collection,
    collectionId: record.collectionId,
    svgContent: record.svgContent
  }
}

async function withIdb<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  if (!isIndexedDbAvailable()) return fallback
  try {
    return await fn()
  } catch (error) {
    if (error instanceof DOMException && error.name === "SecurityError") {
      return fallback
    }
    throw error
  }
}

export async function saveIconRecord(record: StoredIconRecord): Promise<void> {
  await withIdb(undefined, async () => {
    await idbPut(IDB_STORES.icons, record)
  })
}

export async function saveCollectionMeta(meta: OfflineCollectionMeta): Promise<void> {
  await withIdb(undefined, async () => {
    await idbPut(IDB_STORES.meta, meta)
  })
}

export async function getStoredIcon(
  collectionId: string,
  slug: string
): Promise<StoredIconRecord | undefined> {
  return withIdb(undefined, () =>
    idbGet<StoredIconRecord>(IDB_STORES.icons, iconRecordId(collectionId, slug))
  )
}

export async function getCollectionMeta(
  collectionId: string
): Promise<OfflineCollectionMeta | undefined> {
  return withIdb(undefined, () => idbGet<OfflineCollectionMeta>(IDB_STORES.meta, collectionId))
}

export async function isCollectionDownloaded(collectionId: string): Promise<boolean> {
  const meta = await getCollectionMeta(collectionId)
  return Boolean(meta && meta.iconCount > 0)
}

export async function listDownloadedCollectionIdsFromIdb(): Promise<string[]> {
  const all = await listDownloadedCollectionMeta()
  return all.map((m) => m.collectionId)
}

export async function listDownloadedCollectionIds(): Promise<string[]> {
  const idbKeys = await listDownloadedCollectionIdsFromIdb()
  return readAllDownloadedLibraryKeys(idbKeys)
}

export async function listDownloadedCollectionMeta(): Promise<OfflineCollectionMeta[]> {
  const all = await withIdb<OfflineCollectionMeta[]>([], () =>
    idbGetAll<OfflineCollectionMeta>(IDB_STORES.meta)
  )
  return all
    .filter((m) => m.iconCount > 0)
    .sort((a, b) => b.downloadedAt - a.downloadedAt)
}

export async function getIconsForCollection(collectionId: string): Promise<IconHit[]> {
  const records = await withIdb<StoredIconRecord[]>([], () =>
    idbGetAllByIndex<StoredIconRecord>(IDB_STORES.icons, "collectionId", collectionId)
  )
  return records.map(toHit)
}

export async function getAllStoredIcons(): Promise<IconHit[]> {
  const records = await withIdb<StoredIconRecord[]>([], () =>
    idbGetAll<StoredIconRecord>(IDB_STORES.icons)
  )
  return records.map(toHit)
}

export async function clearCollectionOffline(collectionId: string): Promise<void> {
  unmarkDownloadedLibrary(collectionId)
  await withIdb(undefined, async () => {
    await idbClearCollectionIcons(collectionId)
    await idbPut(IDB_STORES.meta, {
      collectionId,
      name: "",
      iconCount: 0,
      downloadedAt: 0
    })
  })
}
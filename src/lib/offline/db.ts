const DB_NAME = "iconbuddy-offline-v1"
const DB_VERSION = 1
const STORE_ICONS = "icons"
const STORE_META = "collections"

let dbPromise: Promise<IDBDatabase> | null = null
let idbDisabled = false

function canUseIndexedDb(): boolean {
  if (idbDisabled) return false
  try {
    return typeof indexedDB !== "undefined"
  } catch {
    idbDisabled = true
    return false
  }
}

export function isIndexedDbAvailable(): boolean {
  return canUseIndexedDb()
}

function markIdbDisabled(error: unknown): void {
  if (error instanceof DOMException && error.name === "SecurityError") {
    idbDisabled = true
    dbPromise = null
  }
}

function openDb(): Promise<IDBDatabase> {
  if (!canUseIndexedDb()) {
    return Promise.reject(new DOMException("IndexedDB unavailable", "SecurityError"))
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      let request: IDBOpenDBRequest
      try {
        request = indexedDB.open(DB_NAME, DB_VERSION)
      } catch (error) {
        markIdbDisabled(error)
        reject(error)
        return
      }
      request.onerror = () => {
        markIdbDisabled(request.error)
        reject(request.error ?? new Error("IndexedDB open failed"))
      }
      request.onsuccess = () => resolve(request.result)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_ICONS)) {
          const icons = db.createObjectStore(STORE_ICONS, { keyPath: "id" })
          icons.createIndex("collectionId", "collectionId", { unique: false })
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: "collectionId" })
        }
      }
    })
  }
  return dbPromise
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"))
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"))
  })
}

export async function idbPut<T>(store: string, value: T): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(store, "readwrite")
  tx.objectStore(store).put(value)
  await txDone(tx)
}

export async function idbGet<T>(store: string, key: string): Promise<T | undefined> {
  const db = await openDb()
  const tx = db.transaction(store, "readonly")
  const req = tx.objectStore(store).get(key)
  const result = await new Promise<T | undefined>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T | undefined)
    req.onerror = () => reject(req.error)
  })
  await txDone(tx)
  return result
}

export async function idbDelete(store: string, key: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(store, "readwrite")
  tx.objectStore(store).delete(key)
  await txDone(tx)
}

export async function idbGetAllByIndex<T>(
  store: string,
  indexName: string,
  key: IDBValidKey
): Promise<T[]> {
  const db = await openDb()
  const tx = db.transaction(store, "readonly")
  const index = tx.objectStore(store).index(indexName)
  const req = index.getAll(key)
  const result = await new Promise<T[]>((resolve, reject) => {
    req.onsuccess = () => resolve((req.result ?? []) as T[])
    req.onerror = () => reject(req.error)
  })
  await txDone(tx)
  return result
}

export async function idbGetAll<T>(store: string): Promise<T[]> {
  const db = await openDb()
  const tx = db.transaction(store, "readonly")
  const req = tx.objectStore(store).getAll()
  const result = await new Promise<T[]>((resolve, reject) => {
    req.onsuccess = () => resolve((req.result ?? []) as T[])
    req.onerror = () => reject(req.error)
  })
  await txDone(tx)
  return result
}

export async function idbClearCollectionIcons(collectionId: string): Promise<void> {
  const icons = await idbGetAllByIndex<StoredIconStub>(STORE_ICONS, "collectionId", collectionId)
  const db = await openDb()
  const tx = db.transaction(STORE_ICONS, "readwrite")
  const store = tx.objectStore(STORE_ICONS)
  for (const icon of icons) {
    store.delete(icon.id)
  }
  await txDone(tx)
}

type StoredIconStub = { id: string }

export const IDB_STORES = {
  icons: STORE_ICONS,
  meta: STORE_META
}

export function iconRecordId(collectionId: string, slug: string): string {
  return `${collectionId}:${slug}`
}
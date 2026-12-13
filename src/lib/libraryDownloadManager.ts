import { markDownloadedLibrary } from "./downloadedLibraries"
import type { IconHit } from "../types/icon"
import {
  clearCollectionIconCache,
  getSessionLibraryIcons,
  loadLibrarySessionWithSvgs,
  setSessionLibraryIcons
} from "./localIconSearch"
import { isIndexedDbAvailable } from "./offline/db"
import { persistCollectionToOffline } from "./offline/persist"
import {
  clearCollectionOffline,
  getIconsForCollection,
  isCollectionDownloaded
} from "./offline/storage"

export type LibraryDownloadPhase = "listing" | "fetching" | "saving"

export type LibraryDownloadJob = {
  collectionId: string
  collectionName: string
  phase: LibraryDownloadPhase
  current: number
  total: number
}

type JobEntry = {
  job: LibraryDownloadJob
  abort: AbortController
  promise: Promise<IconHit[]>
}

const jobs = new Map<string, JobEntry>()
const inflight = new Map<string, Promise<IconHit[]>>()
const listeners = new Set<() => void>()
const completeListeners = new Set<(collectionId: string) => void>()
const EMPTY_DOWNLOADS: LibraryDownloadJob[] = []

let activeDownloadsSnapshot: LibraryDownloadJob[] = EMPTY_DOWNLOADS
let aggregateProgressSnapshot = 0

function computeAggregateProgress(active: LibraryDownloadJob[]): number {
  if (active.length === 0) return 0
  let current = 0
  let total = 0
  for (const job of active) {
    current += job.current
    total += Math.max(job.total, 1)
  }
  if (total <= 0) return 0
  return Math.min(1, current / total)
}

function refreshDownloadSnapshots(): void {
  if (jobs.size === 0) {
    activeDownloadsSnapshot = EMPTY_DOWNLOADS
    aggregateProgressSnapshot = 0
    return
  }
  activeDownloadsSnapshot = [...jobs.values()].map((entry) => ({ ...entry.job }))
  aggregateProgressSnapshot = computeAggregateProgress(activeDownloadsSnapshot)
}

function emit(): void {
  refreshDownloadSnapshots()
  for (const listener of listeners) listener()
}

refreshDownloadSnapshots()

function updateJob(collectionId: string, patch: Partial<LibraryDownloadJob>): void {
  const entry = jobs.get(collectionId)
  if (!entry) return
  Object.assign(entry.job, patch)
  emit()
}

export function subscribeLibraryDownloads(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function onLibraryDownloadSettled(
  listener: (collectionId: string) => void
): () => void {
  completeListeners.add(listener)
  return () => completeListeners.delete(listener)
}

export function getActiveLibraryDownloads(): LibraryDownloadJob[] {
  return activeDownloadsSnapshot
}

export function getLibraryDownloadJob(
  collectionId: string
): LibraryDownloadJob | undefined {
  const entry = jobs.get(collectionId)
  return entry ? { ...entry.job } : undefined
}

export function getAggregateDownloadProgress(): number {
  return aggregateProgressSnapshot
}

function notifyDownloadSettled(collectionId: string): void {
  for (const listener of completeListeners) listener(collectionId)
}

async function loadOfflineLibrarySession(collectionId: string): Promise<IconHit[] | null> {
  if (!isIndexedDbAvailable()) return null
  if (!(await isCollectionDownloaded(collectionId))) return null

  const icons = await getIconsForCollection(collectionId)
  if (icons.length === 0) return null
  if (!icons.every((hit) => Boolean(hit.svgContent))) return null

  return icons
}

async function persistSessionIconsIfNeeded(options: {
  collectionId: string
  collectionName: string
  icons: IconHit[]
  signal?: AbortSignal
}): Promise<void> {
  const { collectionId, collectionName, icons, signal } = options
  if (signal?.aborted) return

  const ready = icons.filter((hit) => Boolean(hit.svgContent))
  if (ready.length === 0) return

  if (isIndexedDbAvailable()) {
    const alreadyOnDevice = await isCollectionDownloaded(collectionId)
    if (!alreadyOnDevice) {
      await persistCollectionToOffline({
        collectionId,
        collectionName,
        icons: ready,
        signal
      })
    }
  }

  markDownloadedLibrary(collectionId)
  notifyDownloadSettled(collectionId)
}

export async function cancelLibraryDownload(collectionId: string): Promise<void> {
  const entry = jobs.get(collectionId)
  entry?.abort.abort()
  await clearCollectionOffline(collectionId)
  clearCollectionIconCache(collectionId)
  jobs.delete(collectionId)
  emit()
  for (const listener of completeListeners) listener(collectionId)
}

async function downloadLibraryFromNetwork(options: {
  collectionId: string
  collectionName: string
  abort: AbortController
}): Promise<IconHit[]> {
  const { collectionId, collectionName, abort } = options

  const icons = await loadLibrarySessionWithSvgs({
    collectionId,
    signal: abort.signal,
    onProgress: (update) => {
      updateJob(collectionId, {
        phase: update.phase,
        current: update.current,
        total: update.total
      })
    }
  })

  if (abort.signal.aborted) {
    throw new DOMException("Aborted", "AbortError")
  }

  if (isIndexedDbAvailable()) {
    const alreadyOnDevice = await isCollectionDownloaded(collectionId)
    if (!alreadyOnDevice) {
      updateJob(collectionId, {
        phase: "saving",
        current: 0,
        total: icons.length
      })
      await persistCollectionToOffline({
        collectionId,
        collectionName,
        icons,
        signal: abort.signal,
        onProgress: (current, total) => {
          updateJob(collectionId, { phase: "saving", current, total })
        }
      })
    }
  }

  markDownloadedLibrary(collectionId)
  return icons
}

export function ensureLibraryDownload(
  collectionId: string,
  collectionName: string
): Promise<IconHit[]> {
  const existingJob = jobs.get(collectionId)
  if (existingJob && !existingJob.abort.signal.aborted) {
    return existingJob.promise
  }

  const inflightPromise = inflight.get(collectionId)
  if (inflightPromise) return inflightPromise

  const cached = getSessionLibraryIcons(collectionId)
  if (cached?.length && cached.every((h) => h.svgContent)) {
    void persistSessionIconsIfNeeded({
      collectionId,
      collectionName,
      icons: cached
    })
    return Promise.resolve(cached)
  }

  const promise = (async (): Promise<IconHit[]> => {
    const offline = await loadOfflineLibrarySession(collectionId)
    if (offline) {
      setSessionLibraryIcons(collectionId, offline)
      markDownloadedLibrary(collectionId)
      notifyDownloadSettled(collectionId)
      return offline
    }

    const abort = new AbortController()
    const job: LibraryDownloadJob = {
      collectionId,
      collectionName,
      phase: "listing",
      current: 0,
      total: 0
    }

    const networkPromise = downloadLibraryFromNetwork({
      collectionId,
      collectionName,
      abort
    })
    jobs.set(collectionId, { job, abort, promise: networkPromise })
    emit()

    try {
      const icons = await networkPromise
      jobs.delete(collectionId)
      emit()
      notifyDownloadSettled(collectionId)
      return icons
    } catch (error) {
      if (
        abort.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        await clearCollectionOffline(collectionId)
        clearCollectionIconCache(collectionId)
        jobs.delete(collectionId)
        emit()
        for (const listener of completeListeners) listener(collectionId)
        throw error
      }
      jobs.delete(collectionId)
      emit()
      throw error
    }
  })()

  inflight.set(collectionId, promise)
  void promise.finally(() => {
    if (inflight.get(collectionId) === promise) inflight.delete(collectionId)
  })

  return promise
}
import type { IconHit } from "../types/icon"
import {
  clearCollectionIconCache,
  getSessionLibraryIcons,
  loadLibrarySessionWithSvgs
} from "./localIconSearch"
import { isIndexedDbAvailable } from "./offline/db"
import { persistCollectionToOffline } from "./offline/persist"
import { clearCollectionOffline } from "./offline/storage"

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

export async function cancelLibraryDownload(collectionId: string): Promise<void> {
  const entry = jobs.get(collectionId)
  entry?.abort.abort()
  await clearCollectionOffline(collectionId)
  clearCollectionIconCache(collectionId)
  jobs.delete(collectionId)
  emit()
  for (const listener of completeListeners) listener(collectionId)
}

export function ensureLibraryDownload(
  collectionId: string,
  collectionName: string
): Promise<IconHit[]> {
  const existing = jobs.get(collectionId)
  if (existing && !existing.abort.signal.aborted) {
    return existing.promise
  }

  const cached = getSessionLibraryIcons(collectionId)
  if (cached?.length && cached.every((h) => h.svgContent)) {
    return Promise.resolve(cached)
  }

  const abort = new AbortController()
  const job: LibraryDownloadJob = {
    collectionId,
    collectionName,
    phase: "listing",
    current: 0,
    total: 0
  }

  const promise = (async (): Promise<IconHit[]> => {
    try {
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

      jobs.delete(collectionId)
      emit()
      for (const listener of completeListeners) listener(collectionId)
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

  jobs.set(collectionId, { job, abort, promise })
  emit()
  return promise
}
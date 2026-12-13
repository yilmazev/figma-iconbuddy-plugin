import {
  markPluginDownloadedLibrary,
  readPluginDownloadedKeys,
  syncPluginDownloadedLibraries,
  unmarkPluginDownloadedLibrary
} from "./pluginClientStorage"

const STORAGE_KEY = "iconbuddy_downloaded_libraries"

type DownloadedEntry = { key: string; at: number }

function readEntries(): DownloadedEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is DownloadedEntry =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as DownloadedEntry).key === "string" &&
        typeof (item as DownloadedEntry).at === "number"
    )
  } catch {
    return []
  }
}

function writeEntries(entries: DownloadedEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch (error) {
    console.warn("downloaded libraries storage failed", error)
  }
}

export function readDownloadedLibraryKeys(): string[] {
  return readEntries()
    .sort((a, b) => b.at - a.at)
    .map((e) => e.key)
}

export function markDownloadedLibrary(key: string): void {
  const now = Date.now()
  const rest = readEntries().filter((e) => e.key !== key)
  writeEntries([{ key, at: now }, ...rest])
  void markPluginDownloadedLibrary(key)
}

export function unmarkDownloadedLibrary(key: string): void {
  writeEntries(readEntries().filter((e) => e.key !== key))
  void unmarkPluginDownloadedLibrary(key)
}

/** Preserves order of `primary`, then appends unseen keys from `secondary`. */
export function mergeDownloadedLibraryKeys(primary: string[], secondary: string[]): string[] {
  const seen = new Set(primary)
  const tail = secondary.filter((key) => !seen.has(key))
  return [...primary, ...tail]
}

export async function readAllDownloadedLibraryKeys(idbKeys: string[] = []): Promise<string[]> {
  const localKeys = readDownloadedLibraryKeys()
  let keys = mergeDownloadedLibraryKeys(idbKeys, localKeys)
  const pluginKeys = await readPluginDownloadedKeys()
  keys = mergeDownloadedLibraryKeys(keys, pluginKeys)
  return keys
}

export async function syncDownloadedLibrariesFromIdb(idbKeys: string[]): Promise<void> {
  const now = Date.now()
  const byKey = new Map(readEntries().map((entry) => [entry.key, entry] as const))
  for (const key of idbKeys) {
    if (!byKey.has(key)) byKey.set(key, { key, at: now })
  }
  writeEntries(
    [...byKey.values()].sort((a, b) => b.at - a.at)
  )
  await syncPluginDownloadedLibraries(await readAllDownloadedLibraryKeys(idbKeys))
}
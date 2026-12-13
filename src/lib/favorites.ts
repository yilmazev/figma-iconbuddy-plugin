const STORAGE_KEY = "iconbuddy_favorite_libraries"

export function readFavoriteLibraries(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((k): k is string => typeof k === "string")
  } catch {
    return []
  }
}

function writeFavoriteLibraries(keys: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys))
  } catch (error) {
    console.warn("favorite libraries storage failed", error)
  }
}

export function isFavoriteLibrary(key: string, favorites?: string[]): boolean {
  const list = favorites ?? readFavoriteLibraries()
  return list.includes(key)
}

export function toggleFavoriteLibrary(key: string, current?: string[]): string[] {
  const base = current ?? readFavoriteLibraries()
  const next = base.includes(key)
    ? base.filter((k) => k !== key)
    : [...base, key]
  writeFavoriteLibraries(next)
  return next
}
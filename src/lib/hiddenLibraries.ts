const STORAGE_KEY = "iconbuddy_hidden_libraries"

export function readHiddenLibraries(): string[] {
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

function writeHiddenLibraries(keys: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys))
  } catch (error) {
    console.warn("hidden libraries storage failed", error)
  }
}

export function isHiddenLibrary(key: string, hidden?: string[]): boolean {
  const list = hidden ?? readHiddenLibraries()
  return list.includes(key)
}

export function toggleHiddenLibrary(key: string, current?: string[]): string[] {
  const base = current ?? readHiddenLibraries()
  const next = base.includes(key)
    ? base.filter((k) => k !== key)
    : [...base, key]
  writeHiddenLibraries(next)
  return next
}
const STORAGE_KEY = "icon_search_usage"
const MAX_RECENT = 10

export type IconSearchUsage = {
  count: number
  lastReset: number
  month: string
  recentQueries: string[]
  lastQuery: string
  lastQueryAt: number
}

function currentMonth(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  return `${y}-${m}`
}

function readUsage(): IconSearchUsage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) throw new Error("empty")
    const parsed = JSON.parse(raw) as Partial<IconSearchUsage>
    return {
      count: typeof parsed.count === "number" ? parsed.count : 0,
      lastReset: typeof parsed.lastReset === "number" ? parsed.lastReset : Date.now(),
      month: typeof parsed.month === "string" ? parsed.month : currentMonth(),
      recentQueries: Array.isArray(parsed.recentQueries) ? parsed.recentQueries.filter((q) => typeof q === "string") : [],
      lastQuery: typeof parsed.lastQuery === "string" ? parsed.lastQuery : "",
      lastQueryAt: typeof parsed.lastQueryAt === "number" ? parsed.lastQueryAt : 0
    }
  } catch {
    return {
      count: 0,
      lastReset: Date.now(),
      month: currentMonth(),
      recentQueries: [],
      lastQuery: "",
      lastQueryAt: 0
    }
  }
}

function writeUsage(usage: IconSearchUsage): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(usage))
}

export function recordSearch(query: string): void {
  const trimmed = query.trim()
  if (!trimmed) return

  const prev = readUsage()
  const month = currentMonth()
  let lastReset = prev.lastReset
  if (prev.month !== month) {
    lastReset = Date.now()
  }

  const recent = [trimmed, ...prev.recentQueries.filter((q) => q !== trimmed)].slice(0, MAX_RECENT)

  writeUsage({
    count: 0,
    lastReset,
    month,
    recentQueries: recent,
    lastQuery: trimmed,
    lastQueryAt: Date.now()
  })
}
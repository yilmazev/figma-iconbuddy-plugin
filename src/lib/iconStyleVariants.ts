/** Longest match first — order matters for `getIconStyleKey`. */
const STYLE_SUFFIXES = [
  "multi-color",
  "two-tone",
  "bold-duotone",
  "line-duotone",
  "duotone-line",
  "outline-rounded",
  "outline-sharp",
  "bold",
  "linear",
  "outline",
  "broken",
  "duotone",
  "twotone",
  "filled",
  "fill",
  "solid",
  "regular",
  "light",
  "thin",
  "sharp",
  "rounded",
  "bulk",
  "remix",
  "line",
] as const

export type IconStyleKey = (typeof STYLE_SUFFIXES)[number] | "default"

/** UI tab id: known style, aggregate, or uncategorized slugs. */
export type IconStyleTabKey = IconStyleKey | "all" | "other"

const STYLE_ORDER: IconStyleKey[] = [
  "default",
  "outline",
  "linear",
  "line",
  "bold",
  "fill",
  "filled",
  "broken",
  "duotone",
  "duotone-line",
  "bold-duotone",
  "line-duotone",
  "twotone",
  "two-tone",
  "rounded",
  "sharp",
  "outline-rounded",
  "outline-sharp",
  "solid",
  "regular",
  "light",
  "thin",
  "remix",
  "bulk",
  "multi-color",
]

const STYLE_LABELS: Record<IconStyleKey, string> = {
  default: "Default",
  outline: "Outline",
  linear: "Linear",
  line: "Line",
  bold: "Bold",
  fill: "Fill",
  filled: "Fill",
  broken: "Broken",
  duotone: "Duotone",
  "duotone-line": "Duotone line",
  "bold-duotone": "Bold duotone",
  "line-duotone": "Line duotone",
  rounded: "Rounded",
  sharp: "Sharp",
  "outline-rounded": "Outline rounded",
  "outline-sharp": "Outline sharp",
  solid: "Solid",
  regular: "Regular",
  light: "Light",
  thin: "Thin",
  twotone: "Two tone",
  "two-tone": "Two tone",
  remix: "Remix",
  bulk: "Bulk",
  "multi-color": "Multi color",
}

/** Tabs compare/filter by canonical key (e.g. filled → fill). */
const STYLE_TAB_CANONICAL: Partial<Record<IconStyleKey, IconStyleKey>> = {
  filled: "fill",
  twotone: "two-tone",
}

export type IconStyleTab = {
  key: IconStyleTabKey
  label: string
  count: number
}

export type IconStyleContext = {
  treatLineAsStyle: boolean
}

function detectLineFillStyle(slugs: readonly string[]): boolean {
  let fill = 0
  let line = 0
  let paired = 0
  const fillBases = new Set<string>()

  for (const slug of slugs) {
    if (!slug.endsWith("-fill")) continue
    fill++
    fillBases.add(slug.slice(0, -"-fill".length))
  }

  for (const slug of slugs) {
    if (!slug.endsWith("-line")) continue
    line++
    if (fillBases.has(slug.slice(0, -"-line".length))) paired++
  }

  if (fill < 20 || line < 20) return false
  return paired / Math.min(fill, line) > 0.5
}

export function createIconStyleContext(slugs: readonly string[]): IconStyleContext {
  return { treatLineAsStyle: detectLineFillStyle(slugs) }
}

export function canonicalStyleTabKey(styleKey: IconStyleKey): IconStyleKey {
  return STYLE_TAB_CANONICAL[styleKey] ?? styleKey
}

export function getIconStyleKey(slug: string, context?: IconStyleContext): IconStyleKey {
  for (const suffix of STYLE_SUFFIXES) {
    if (suffix === "line" && !context?.treatLineAsStyle) continue
    if (slug.endsWith(`-${suffix}`)) return suffix
  }
  return "default"
}

export function iconMatchesStyleTab(
  slug: string,
  tabKey: IconStyleTabKey,
  context?: IconStyleContext
): boolean {
  if (tabKey === "all") return true
  if (tabKey === "other") {
    return getIconStyleKey(slug, context) === "default"
  }
  return canonicalStyleTabKey(getIconStyleKey(slug, context)) === canonicalStyleTabKey(tabKey)
}

export function getIconBaseSlug(slug: string, styleKey: IconStyleKey = getIconStyleKey(slug)): string {
  if (styleKey === "default") return slug
  return slug.slice(0, -(styleKey.length + 1))
}

export function styleLabel(styleKey: IconStyleKey): string {
  return STYLE_LABELS[styleKey] ?? titleCase(styleKey.replace(/-/g, " "))
}

function titleCase(value: string): string {
  return value.replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function sortStyleKeys(keys: IconStyleKey[]): IconStyleKey[] {
  return [...keys].sort((a, b) => {
    const ia = STYLE_ORDER.indexOf(a)
    const ib = STYLE_ORDER.indexOf(b)
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
  })
}

function mergeIconStyleTabsByLabel(tabs: IconStyleTab[]): IconStyleTab[] {
  const byLabel = new Map<string, IconStyleTab>()

  for (const tab of tabs) {
    const canonKey = canonicalStyleTabKey(tab.key)
    const existing = byLabel.get(tab.label)
    if (!existing) {
      byLabel.set(tab.label, { key: canonKey, label: tab.label, count: tab.count })
      continue
    }

    const preferKey =
      STYLE_ORDER.indexOf(canonKey) < STYLE_ORDER.indexOf(existing.key) ? canonKey : existing.key
    byLabel.set(tab.label, {
      key: preferKey,
      label: tab.label,
      count: existing.count + tab.count,
    })
  }

  const merged = [...byLabel.values()]
  merged.sort(
    (a, b) => STYLE_ORDER.indexOf(a.key) - STYLE_ORDER.indexOf(b.key)
  )
  return merged
}

function promoteDefaultToOtherTab(tabs: IconStyleTab[]): IconStyleTab[] {
  const hasNamedStyles = tabs.some((tab) => tab.key !== "default")
  if (!hasNamedStyles) return tabs

  const defaultTab = tabs.find((tab) => tab.key === "default")
  if (!defaultTab || defaultTab.count === 0) {
    return tabs.filter((tab) => tab.key !== "default")
  }

  const rest = tabs.filter((tab) => tab.key !== "default")
  return [...rest, { key: "other", label: "Other", count: defaultTab.count }]
}

function prependAllStyleTab(tabs: IconStyleTab[], totalIcons: number): IconStyleTab[] {
  if (tabs.length <= 1) return tabs
  return [{ key: "all", label: "All", count: totalIcons }, ...tabs]
}

export function buildIconStyleTabs(slugs: string[]): IconStyleTab[] {
  const context = createIconStyleContext(slugs)
  const counts = new Map<IconStyleKey, number>()
  for (const slug of slugs) {
    const key = getIconStyleKey(slug, context)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const keys = sortStyleKeys([...counts.keys()])

  const tabs = keys.map((key) => ({
    key: canonicalStyleTabKey(key),
    label: styleLabel(key),
    count: counts.get(key) ?? 0,
  }))

  const styleTabs = promoteDefaultToOtherTab(mergeIconStyleTabsByLabel(tabs))
  return prependAllStyleTab(styleTabs, slugs.length)
}

export function shouldShowIconStyleTabs(tabs: IconStyleTab[]): boolean {
  return tabs.some((tab) => tab.key === "all")
}

export function pickDefaultStyleTab(tabs: IconStyleTab[]): IconStyleTabKey {
  if (tabs.some((tab) => tab.key === "all")) return "all"
  if (tabs.length === 0) return "all"
  const primary = tabs.filter((tab) => tab.key !== "other")
  const pool = primary.length > 0 ? primary : tabs
  return pool.reduce((best, tab) => (tab.count > best.count ? tab : best), pool[0]).key
}
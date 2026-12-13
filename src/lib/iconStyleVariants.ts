const STYLE_SUFFIXES = [
  "bold-duotone",
  "line-duotone",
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
] as const

export type IconStyleKey = (typeof STYLE_SUFFIXES)[number] | "default"

const STYLE_ORDER: IconStyleKey[] = [
  "default",
  "outline",
  "linear",
  "bold",
  "fill",
  "filled",
  "broken",
  "duotone",
  "bold-duotone",
  "line-duotone",
  "rounded",
  "sharp",
  "outline-rounded",
  "outline-sharp",
  "solid",
  "regular",
  "light",
  "thin",
  "twotone"
]

const STYLE_LABELS: Record<IconStyleKey, string> = {
  default: "Outline",
  outline: "Outline",
  linear: "Linear",
  bold: "Bold",
  fill: "Fill",
  filled: "Fill",
  broken: "Broken",
  duotone: "Duotone",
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
  twotone: "Two tone"
}

export type IconStyleTab = {
  key: IconStyleKey
  label: string
  count: number
}

export function getIconStyleKey(slug: string): IconStyleKey {
  for (const suffix of STYLE_SUFFIXES) {
    if (slug.endsWith(`-${suffix}`)) return suffix
  }
  return "default"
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

export function buildIconStyleTabs(slugs: string[]): IconStyleTab[] {
  const counts = new Map<IconStyleKey, number>()
  for (const slug of slugs) {
    const key = getIconStyleKey(slug)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const keys = [...counts.keys()]
  keys.sort((a, b) => {
    const ia = STYLE_ORDER.indexOf(a)
    const ib = STYLE_ORDER.indexOf(b)
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
  })

  return keys.map((key) => ({
    key,
    label: styleLabel(key),
    count: counts.get(key) ?? 0
  }))
}

export function shouldShowIconStyleTabs(tabs: IconStyleTab[]): boolean {
  return tabs.length > 1
}

export function pickDefaultStyleTab(tabs: IconStyleTab[]): IconStyleKey {
  if (tabs.length === 0) return "default"
  return tabs.reduce((best, tab) => (tab.count > best.count ? tab : best), tabs[0]).key
}
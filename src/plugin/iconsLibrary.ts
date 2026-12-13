import { applyIconStyle, extractIconStyle, scaleStrokeWeights } from "./iconStyle"
import { slugify } from "./slugify"

const ICONS_ROOT_NAME = "Icons"
const ICON_VARIANT_PROP = "icon"
const ICON_SIZE = 24
const GRID_GAP = 16

type LayoutContainer = FrameNode | ComponentSetNode

function variantComponentName(iconName: string): string {
  return `${ICON_VARIANT_PROP}=${iconName}`
}

function parseVariantIconName(component: ComponentNode): string | null {
  const fromProps = component.variantProperties?.[ICON_VARIANT_PROP]
  if (typeof fromProps === "string") return fromProps

  const prefix = `${ICON_VARIANT_PROP}=`
  if (component.name.startsWith(prefix)) {
    return component.name.slice(prefix.length)
  }
  if (component.name && component.name !== "null") {
    return component.name
  }
  return null
}

function findIconsSet(): ComponentSetNode | null {
  const found = figma.root.findAll(
    (node): node is ComponentSetNode =>
      node.type === "COMPONENT_SET" && node.name === ICONS_ROOT_NAME
  )
  return found[0] ?? null
}

function findIconsFrame(): FrameNode | null {
  const found = figma.root.findAll(
    (node): node is FrameNode => node.type === "FRAME" && node.name === ICONS_ROOT_NAME
  )
  return found[0] ?? null
}

function configureIconsLayout(container: LayoutContainer): void {
  container.layoutMode = "HORIZONTAL"
  container.layoutWrap = "WRAP"
  container.primaryAxisSizingMode = "AUTO"
  container.counterAxisSizingMode = "AUTO"
  container.itemSpacing = GRID_GAP
  container.paddingLeft = GRID_GAP
  container.paddingRight = GRID_GAP
  container.paddingTop = GRID_GAP
  container.paddingBottom = GRID_GAP
}

function normalizeVariantNames(components: ComponentNode[]): void {
  for (const comp of components) {
    const iconName = parseVariantIconName(comp)
    if (iconName) {
      comp.name = variantComponentName(iconName)
    }
  }
}

function collectComponentsForSet(): ComponentNode[] {
  const frame = findIconsFrame()
  const fromFrame = frame
    ? frame.children.filter((child): child is ComponentNode => child.type === "COMPONENT")
    : []

  const legacyParent = figma.root.findAll(
    (node): node is ComponentNode =>
      node.type === "COMPONENT" && node.name === ICONS_ROOT_NAME
  )[0]

  const fromLegacy = legacyParent
    ? legacyParent.children.filter((child): child is ComponentNode => child.type === "COMPONENT")
    : []

  const all = [...fromFrame, ...fromLegacy]
  normalizeVariantNames(all)
  return all
}

function migrateToComponentSet(components: ComponentNode[]): ComponentSetNode | null {
  if (components.length === 0) return null

  const frame = findIconsFrame()
  const parent = frame?.parent ?? figma.currentPage
  const index = frame ? parent.children.indexOf(frame) : parent.children.length

  const set = figma.combineAsVariants(components, parent, index)
  set.name = ICONS_ROOT_NAME
  configureIconsLayout(set)
  frame?.remove()

  const legacyParent = figma.root.findAll(
    (node): node is ComponentNode =>
      node.type === "COMPONENT" && node.name === ICONS_ROOT_NAME
  )[0]
  if (legacyParent && legacyParent !== set && legacyParent.parent) {
    legacyParent.remove()
  }

  return set
}

function removeOrphanIconsNodes(keepSet: ComponentSetNode): void {
  for (const node of figma.root.findAll()) {
    if (node.id === keepSet.id) continue
    if (node.type === "COMPONENT" && node.name === ICONS_ROOT_NAME) {
      node.remove()
      continue
    }
    if (node.type === "FRAME" && node.name === ICONS_ROOT_NAME) {
      node.remove()
    }
  }
}

function ensureIconsSet(): ComponentSetNode | null {
  const existing = findIconsSet()
  if (existing) {
    configureIconsLayout(existing)
    removeOrphanIconsNodes(existing)
    return existing
  }

  const loose = collectComponentsForSet()
  if (loose.length === 0) return null

  const set = migrateToComponentSet(loose)
  if (set) removeOrphanIconsNodes(set)
  return set
}

function fitNodeInSquare(node: SceneNode, size: number): void {
  if (!("resize" in node)) return
  const width = node.width
  const height = node.height
  if (width <= 0 || height <= 0) return
  const scale = Math.min(size / width, size / height)
  scaleStrokeWeights(node, scale)
  node.resize(width * scale, height * scale)
  node.x = (size - node.width) / 2
  node.y = (size - node.height) / 2
}

function createIconComponentFromSvg(svg: string, iconName: string): ComponentNode {
  const graphic = figma.createNodeFromSvg(svg)
  const frame = figma.createFrame()
  frame.resize(ICON_SIZE, ICON_SIZE)
  frame.clipsContent = true
  frame.fills = []
  frame.appendChild(graphic)
  fitNodeInSquare(graphic, ICON_SIZE)

  const iconComp = figma.createComponentFromNode(frame)
  iconComp.name = variantComponentName(iconName)
  iconComp.resize(ICON_SIZE, ICON_SIZE)
  return iconComp
}

function replaceComponentContent(target: ComponentNode, source: ComponentNode): void {
  for (const child of [...target.children]) {
    child.remove()
  }
  for (const child of [...source.children]) {
    target.appendChild(child.clone())
  }
  target.resize(source.width, source.height)
  source.remove()
}

function getFirstVariantForStyle(
  set: ComponentSetNode,
  exclude?: ComponentNode
): ComponentNode | null {
  const components = set.children.filter(
    (child): child is ComponentNode =>
      child.type === "COMPONENT" && child !== exclude
  )
  if (components.length === 0) return null
  const sorted = [...components].sort((a, b) => {
    const aName = parseVariantIconName(a) ?? a.name
    const bName = parseVariantIconName(b) ?? b.name
    return aName.localeCompare(bName, "en")
  })
  return sorted[0] ?? null
}

function findVariantByIconName(set: ComponentSetNode, iconName: string): ComponentNode | undefined {
  const targetName = variantComponentName(iconName)
  for (const child of set.children) {
    if (child.type !== "COMPONENT") continue
    if (child.name === targetName) return child
    if (parseVariantIconName(child) === iconName) return child
  }
  return undefined
}

export function sortIconChildrenAlphabetically(iconsSet: ComponentSetNode): void {
  const components = iconsSet.children.filter(
    (child): child is ComponentNode => child.type === "COMPONENT"
  )
  const sorted = [...components].sort((a, b) => {
    const aName = parseVariantIconName(a) ?? a.name
    const bName = parseVariantIconName(b) ?? b.name
    return aName.localeCompare(bName, "en")
  })
  sorted.forEach((child, index) => {
    iconsSet.insertChild(index, child)
  })
}

async function fetchSvg(collectionId: string, slug: string): Promise<string> {
  const url = `https://files.svgcdn.io/${encodeURIComponent(collectionId)}/${encodeURIComponent(slug)}.svg`
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`SVG fetch failed (${response.status})`)
  }
  return response.text()
}

export async function addIconToLibrary(options: {
  collectionId: string
  slug: string
  title: string
  svgContent?: string
}): Promise<ComponentNode> {
  const { collectionId, slug, title, svgContent } = options
  const iconName = slugify(slug) || slugify(title) || slug || "icon"

  const svg = svgContent ?? await fetchSvg(collectionId, slug)

  let iconsSet = ensureIconsSet()
  let result: ComponentNode

  if (!iconsSet) {
    const fresh = createIconComponentFromSvg(svg, iconName)
    iconsSet = figma.combineAsVariants([fresh], figma.currentPage)
    iconsSet.name = ICONS_ROOT_NAME
    configureIconsLayout(iconsSet)
    result = fresh
  } else {
    const styleSource = getFirstVariantForStyle(iconsSet)
    const iconStyle = styleSource ? extractIconStyle(styleSource) : null

    const existing = findVariantByIconName(iconsSet, iconName)
    if (existing) {
      const refForUpdate = getFirstVariantForStyle(iconsSet, existing) ?? existing
      const styleForUpdate = extractIconStyle(refForUpdate) ?? iconStyle
      const fresh = createIconComponentFromSvg(svg, iconName)
      if (styleForUpdate) applyIconStyle(fresh, styleForUpdate)
      replaceComponentContent(existing, fresh)
      existing.name = variantComponentName(iconName)
      result = existing
    } else {
      const fresh = createIconComponentFromSvg(svg, iconName)
      if (iconStyle) applyIconStyle(fresh, iconStyle)
      iconsSet.appendChild(fresh)
      result = fresh
    }
  }

  sortIconChildrenAlphabetically(iconsSet)
  removeOrphanIconsNodes(iconsSet)

  figma.currentPage.selection = [result]
  figma.viewport.scrollAndZoomIntoView([iconsSet])
  return result
}
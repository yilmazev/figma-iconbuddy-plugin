type GeometryNode = SceneNode & GeometryMixin

type IconStyle = {
  fills: Paint[]
  strokes: Paint[]
  strokeWeight: number
  strokeAlign: StrokeAlign
}

function isGeometryNode(node: SceneNode): node is GeometryNode {
  return "fills" in node
}

function collectGeometryNodes(root: SceneNode): GeometryNode[] {
  const nodes: GeometryNode[] = []
  const walk = (node: SceneNode) => {
    if (isGeometryNode(node)) nodes.push(node)
    if ("children" in node) {
      for (const child of node.children) walk(child)
    }
  }
  walk(root)
  return nodes
}

function clonePaints(paints: readonly Paint[]): Paint[] {
  return JSON.parse(JSON.stringify(paints)) as Paint[]
}

function paintsHaveVisibleColor(paints: readonly Paint[]): boolean {
  return paints.some((p) => p.visible !== false && (p.type === "SOLID" || p.type === "GRADIENT_LINEAR"))
}

function readPaints(value: Paint[] | typeof figma.mixed): Paint[] {
  if (value === figma.mixed) return []
  return [...value]
}

export function extractIconStyle(variant: ComponentNode): IconStyle | null {
  const geometries = collectGeometryNodes(variant)
  for (const node of geometries) {
    const fills = readPaints(node.fills)
    if (paintsHaveVisibleColor(fills)) {
      return {
        fills: clonePaints(fills),
        strokes: clonePaints(readPaints(node.strokes)),
        strokeWeight: typeof node.strokeWeight === "number" ? node.strokeWeight : 1,
        strokeAlign: node.strokeAlign
      }
    }
  }
  for (const node of geometries) {
    const strokes = readPaints(node.strokes)
    if (paintsHaveVisibleColor(strokes)) {
      return {
        fills: [],
        strokes: clonePaints(strokes),
        strokeWeight: typeof node.strokeWeight === "number" ? node.strokeWeight : 1,
        strokeAlign: node.strokeAlign
      }
    }
  }
  return null
}

export function applyIconStyle(variant: ComponentNode, style: IconStyle): void {
  for (const node of collectGeometryNodes(variant)) {
    if (style.fills.length > 0) {
      node.fills = clonePaints(style.fills)
    }
    if (style.strokes.length > 0) {
      node.strokes = clonePaints(style.strokes)
      node.strokeWeight = style.strokeWeight
      node.strokeAlign = style.strokeAlign
    }
  }
}
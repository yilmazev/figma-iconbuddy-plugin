import type { IconHit } from "../types/icon"
import { svgUrl } from "./iconUrl"

export function iconPreviewSrc (hit: IconHit): string {
  if (hit.svgContent) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(hit.svgContent)}`
  }
  return svgUrl(hit.collectionId, hit.slug)
}
/// <reference types="@figma/plugin-typings" />

import type { InsertIconPayload } from "../types/icon"
import { addIconToLibrary } from "./iconsLibrary"
import { notifyError, notifySuccess } from "./notify"
import { slugify } from "./slugify"

declare const __html__: string

figma.showUI(__html__, { width: 420, height: 720 })

figma.ui.onmessage = async (msg: { type?: string; payload?: InsertIconPayload }) => {
  if (!msg || msg.type !== "insert-icon" || !msg.payload) return

  const { collectionId, slug, title, svgContent } = msg.payload
  if (!collectionId || !slug) {
    notifyError("Missing icon data", 4000)
    return
  }

  const iconName = slugify(title || slug) || slug

  try {
    await addIconToLibrary({
      collectionId,
      slug,
      title: title || slug,
      svgContent
    })
    notifySuccess(`“${iconName}” added to Icons`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error("insert-icon error", error)
    notifyError(`Could not add icon: ${message}`)
  }
}
/// <reference types="@figma/plugin-typings" />

import type { InsertIconPayload } from "../types/icon"
import { addIconToLibrary } from "./iconsLibrary"
import { notifyError, notifySuccess } from "./notify"
import { slugify } from "./slugify"

declare const __html__: string

const DOWNLOADED_LIBRARIES_KEY = "iconbuddy_downloaded_libraries"

figma.showUI(__html__, { width: 420, height: 720 })

async function readDownloadedLibraryKeys(): Promise<string[]> {
  const raw = await figma.clientStorage.getAsync(DOWNLOADED_LIBRARIES_KEY)
  if (!Array.isArray(raw)) return []
  return raw.filter((key): key is string => typeof key === "string")
}

async function writeDownloadedLibraryKeys(keys: string[]): Promise<void> {
  await figma.clientStorage.setAsync(DOWNLOADED_LIBRARIES_KEY, keys)
}

function postDownloadedLibraries(requestId: string, keys: string[]): void {
  figma.ui.postMessage({
    type: "downloaded-libraries",
    requestId,
    keys
  })
}

figma.ui.onmessage = async (msg: {
  type?: string
  requestId?: string
  key?: string
  keys?: string[]
  payload?: InsertIconPayload
}) => {
  if (!msg?.type) return

  if (msg.type === "get-downloaded-libraries" && msg.requestId) {
    const keys = await readDownloadedLibraryKeys()
    postDownloadedLibraries(msg.requestId, keys)
    return
  }

  if (msg.type === "mark-downloaded-library" && msg.requestId && msg.key) {
    const keys = await readDownloadedLibraryKeys()
    const next = [msg.key, ...keys.filter((k) => k !== msg.key)]
    await writeDownloadedLibraryKeys(next)
    postDownloadedLibraries(msg.requestId, next)
    return
  }

  if (msg.type === "unmark-downloaded-library" && msg.requestId && msg.key) {
    const keys = (await readDownloadedLibraryKeys()).filter((k) => k !== msg.key)
    await writeDownloadedLibraryKeys(keys)
    postDownloadedLibraries(msg.requestId, keys)
    return
  }

  if (msg.type === "sync-downloaded-libraries" && msg.requestId && Array.isArray(msg.keys)) {
    const keys = msg.keys.filter((k): k is string => typeof k === "string")
    await writeDownloadedLibraryKeys(keys)
    postDownloadedLibraries(msg.requestId, keys)
    return
  }

  if (msg.type !== "insert-icon" || !msg.payload) return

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
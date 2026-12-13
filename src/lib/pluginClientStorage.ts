const REQUEST_TIMEOUT_MS = 8_000

type DownloadedLibrariesMessage = {
  type: "downloaded-libraries"
  requestId: string
  keys: string[]
}

let listenerInstalled = false
let cachedKeys: string[] | null = null
const pending = new Map<
  string,
  { resolve: (keys: string[]) => void; reject: (error: Error) => void }
>()

function installListener(): void {
  if (listenerInstalled) return
  listenerInstalled = true
  window.addEventListener("message", (event) => {
    const msg = event.data?.pluginMessage as DownloadedLibrariesMessage | undefined
    if (!msg || msg.type !== "downloaded-libraries" || !msg.requestId) return
    const entry = pending.get(msg.requestId)
    if (!entry) return
    pending.delete(msg.requestId)
    cachedKeys = Array.isArray(msg.keys) ? msg.keys.filter((k) => typeof k === "string") : []
    entry.resolve(cachedKeys)
  })
}

function postDownloadedRequest(
  type: "get-downloaded-libraries" | "mark-downloaded-library" | "unmark-downloaded-library" | "sync-downloaded-libraries",
  extra?: Record<string, unknown>
): Promise<string[]> {
  installListener()
  const requestId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      if (!pending.has(requestId)) return
      pending.delete(requestId)
      reject(new Error("plugin storage request timed out"))
    }, REQUEST_TIMEOUT_MS)

    pending.set(requestId, {
      resolve: (keys) => {
        window.clearTimeout(timer)
        resolve(keys)
      },
      reject: (error) => {
        window.clearTimeout(timer)
        reject(error)
      }
    })

    parent.postMessage(
      {
        pluginMessage: {
          type,
          requestId,
          ...extra
        }
      },
      "*"
    )
  })
}

export async function readPluginDownloadedKeys(): Promise<string[]> {
  if (cachedKeys) return [...cachedKeys]
  try {
    const keys = await postDownloadedRequest("get-downloaded-libraries")
    cachedKeys = keys
    return [...keys]
  } catch {
    return []
  }
}

export async function markPluginDownloadedLibrary(key: string): Promise<string[]> {
  try {
    const keys = await postDownloadedRequest("mark-downloaded-library", { key })
    cachedKeys = keys
    return keys
  } catch {
    return cachedKeys ? [...cachedKeys] : []
  }
}

export async function unmarkPluginDownloadedLibrary(key: string): Promise<string[]> {
  try {
    const keys = await postDownloadedRequest("unmark-downloaded-library", { key })
    cachedKeys = keys
    return keys
  } catch {
    return cachedKeys ? [...cachedKeys] : []
  }
}

export async function syncPluginDownloadedLibraries(keys: string[]): Promise<string[]> {
  try {
    const merged = await postDownloadedRequest("sync-downloaded-libraries", { keys })
    cachedKeys = merged
    return merged
  } catch {
    return cachedKeys ? [...cachedKeys] : []
  }
}

export function clearPluginDownloadedCache(): void {
  cachedKeys = null
}
const EMOJI = {
  success: "✅",
  error: "❌"
} as const

export function notifySuccess(message: string, timeout = 3000): void {
  figma.notify(`${message} ${EMOJI.success}`, { timeout })
}

export function notifyError(message: string, timeout = 5000): void {
  figma.notify(`${message} ${EMOJI.error}`, { error: true, timeout })
}
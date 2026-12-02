import { useSyncExternalStore } from 'react'

// One short message at a time, shown at the bottom of the screen.

let message: string | null = null
let timer: number | undefined
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function showToast(text: string, ms = 7000) {
  message = text
  window.clearTimeout(timer)
  timer = window.setTimeout(hideToast, ms)
  emit()
}

export function hideToast() {
  message = null
  emit()
}

export function useToast(): string | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => message,
  )
}

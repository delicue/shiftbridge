import { isAppState } from './engine/schema'
import type { AppState } from './engine'

const STORAGE_KEY = 'shiftbridge.v1'
const IMPORTED_KEY = 'shiftbridge.v1.imported'

export function readLocalSnapshot(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    return isAppState(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function markLocalImported(): void {
  localStorage.setItem(IMPORTED_KEY, '1')
  localStorage.removeItem(STORAGE_KEY)
}

export function hasPendingLocalImport(): boolean {
  return Boolean(readLocalSnapshot()) && localStorage.getItem(IMPORTED_KEY) !== '1'
}

export { STORAGE_KEY }

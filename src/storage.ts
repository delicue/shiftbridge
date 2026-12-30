import { cloneState, createSeedState, type AppState } from './engine'

const STORAGE_KEY = 'shiftbridge.v1'

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedState()
    const parsed = JSON.parse(raw) as AppState
    if (parsed?.version !== 1 || !Array.isArray(parsed.staff) || !Array.isArray(parsed.shifts)) {
      return createSeedState()
    }
    return parsed
  } catch {
    return createSeedState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function resetState(): AppState {
  const seed = createSeedState()
  saveState(seed)
  return seed
}

export function snapshot(state: AppState): AppState {
  return cloneState(state)
}

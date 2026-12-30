import { cloneState, createSeedState, isAppState, MAX_STORAGE_CHARS, type AppState } from './engine'

const STORAGE_KEY = 'shiftbridge.v1'

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedState()
    if (raw.length > MAX_STORAGE_CHARS) return createSeedState()
    const parsed: unknown = JSON.parse(raw)
    if (!isAppState(parsed)) return createSeedState()
    return parsed
  } catch {
    return createSeedState()
  }
}

export function saveState(state: AppState): void {
  if (!isAppState(state)) return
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

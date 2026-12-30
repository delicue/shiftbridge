import { beforeEach, describe, expect, it } from 'vitest'
import { createSeedState } from './engine'
import { loadState, saveState } from './storage'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear() {
      data.clear()
    },
    getItem(key: string) {
      return data.get(key) ?? null
    },
    key(index: number) {
      return [...data.keys()][index] ?? null
    },
    removeItem(key: string) {
      data.delete(key)
    },
    setItem(key: string, value: string) {
      data.set(key, value)
    },
  }
}

describe('persisted state validation', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage(), configurable: true })
  })

  it('falls back to seed data when JSON is corrupted', () => {
    localStorage.setItem('shiftbridge.v1', '{not json')
    expect(loadState().staff.some((person) => person.id === 'c-maria')).toBe(true)
  })

  it('falls back to seed data when the schema is tampered', () => {
    const seed = createSeedState()
    localStorage.setItem('shiftbridge.v1', JSON.stringify({ ...seed, shifts: [{ id: 1 }] }))
    const loaded = loadState()
    expect(loaded.shifts.every((shift) => typeof shift.id === 'string')).toBe(true)
    expect(loaded.weekStart).toBe(seed.weekStart)
  })

  it('round-trips a valid saved state', () => {
    const seed = createSeedState()
    seed.activeTeamId = 'restaurant'
    saveState(seed)
    expect(loadState().activeTeamId).toBe('restaurant')
  })
})

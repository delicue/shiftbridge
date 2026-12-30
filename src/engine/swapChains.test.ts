import { describe, expect, it } from 'vitest'
import { createSeedState } from './seed'
import { applySwapChain, findSwapChains } from './swapChains'
import { rankReplacements } from './ranking'

describe('swap-chain search', () => {
  it('does not propose chains when a direct replacement exists', () => {
    const state = createSeedState()
    const open = state.shifts.find((shift) => shift.id === 'c-wed-rn-am')!
    open.assignedStaffId = null
    expect(findSwapChains(state.staff, state.shifts, open.id, 'c-elena')).toEqual([])
  })

  it('finds a deterministic 2-person chain for Maria Tuesday 7-3', () => {
    const state = createSeedState()
    const open = state.shifts.find((shift) => shift.id === 'c-tue-rn-am')!
    open.assignedStaffId = null
    expect(rankReplacements(state.staff, state.shifts, open.id, 'c-maria').eligible).toHaveLength(0)
    const chains = findSwapChains(state.staff, state.shifts, open.id, 'c-maria')
    expect(chains.length).toBeGreaterThan(0)
    expect(chains[0].length).toBe(2)
    expect(chains[0].steps).toHaveLength(2)
    expect(chains[0].summary).toMatch(/covers/)
    const again = findSwapChains(state.staff, state.shifts, open.id, 'c-maria')
    expect(again.map((chain) => chain.id)).toEqual(chains.map((chain) => chain.id))

    const applied = applySwapChain(state.shifts, chains[0])
    const filled = applied.find((shift) => shift.id === open.id)
    expect(filled?.assignedStaffId).toBe(chains[0].steps[1].staffId)
    const vacated = applied.find((shift) => shift.id === chains[0].steps[0].toShiftId)
    expect(vacated?.assignedStaffId).toBe(chains[0].steps[0].staffId)
  })

  it('finds a 3-person chain for Elena Thursday 7-3', () => {
    const state = createSeedState()
    const open = state.shifts.find((shift) => shift.id === 'c-thu-rn-am')!
    open.assignedStaffId = null
    expect(rankReplacements(state.staff, state.shifts, open.id, 'c-elena').eligible).toHaveLength(0)
    const chains = findSwapChains(state.staff, state.shifts, open.id, 'c-elena')
    const triple = chains.find((chain) => chain.length === 3)
    expect(chains.some((chain) => chain.length === 2)).toBe(false)
    expect(triple).toBeTruthy()
    expect(triple?.steps).toHaveLength(3)
    expect(triple?.steps[2].toShiftId).toBe(open.id)
    expect(triple?.steps.map((step) => step.explanation).join(' ')).toMatch(/chain|freed|cover/i)
  })
})

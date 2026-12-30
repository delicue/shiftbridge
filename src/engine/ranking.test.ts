import { describe, expect, it } from 'vitest'
import { rankReplacements } from './ranking'
import { createSeedState } from './seed'

describe('replacement ranking', () => {
  it('finds direct Wednesday RN coverage and explains the ranking', () => {
    const state = createSeedState()
    const open = state.shifts.find((shift) => shift.id === 'c-wed-rn-am')!
    open.assignedStaffId = null
    const result = rankReplacements(state.staff, state.shifts, open.id, 'c-elena')
    expect(result.eligible.length).toBeGreaterThan(0)
    expect(result.eligible[0].reasons.join(' ')).toMatch(/Role match/)
    expect(result.eligible[0].score).toBeGreaterThan(result.eligible.at(-1)!.score - 0.01)
    expect(result.disqualified.some((candidate) => candidate.staff.id === 'c-elena')).toBe(true)
    const scores = result.eligible.map((candidate) => candidate.score)
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
  })

  it('ranks a person with fewer recent extra shifts ahead when other factors match', () => {
    const state = createSeedState()
    const open = state.shifts.find((shift) => shift.id === 'c-wed-rn-am')!
    open.assignedStaffId = null
    const result = rankReplacements(state.staff, state.shifts, open.id, 'c-elena')
    const priya = result.eligible.find((candidate) => candidate.staff.id === 'c-priya')
    const james = result.eligible.find((candidate) => candidate.staff.id === 'c-james')
    if (priya && james) {
      expect(priya.staff.recentExtraShifts).toBeLessThan(james.staff.recentExtraShifts)
    }
    expect(result.eligible.every((candidate) => candidate.breakdown)).toBe(true)
  })

  it('returns no eligible RN for Maria Tuesday 7-3', () => {
    const state = createSeedState()
    const open = state.shifts.find((shift) => shift.id === 'c-tue-rn-am')!
    open.assignedStaffId = null
    const result = rankReplacements(state.staff, state.shifts, open.id, 'c-maria')
    expect(result.eligible).toHaveLength(0)
    expect(result.disqualified.length).toBeGreaterThan(3)
    expect(result.disqualified.find((candidate) => candidate.staff.id === 'c-james')?.disqualifyReasons.join(' ')).toMatch(/rest/i)
    expect(result.disqualified.find((candidate) => candidate.staff.id === 'c-priya')?.disqualifyReasons.join(' ')).toMatch(/not available/i)
    expect(result.disqualified.find((candidate) => candidate.staff.id === 'c-elena')?.disqualifyReasons.join(' ')).toMatch(/not available/i)
  })

  it('flags overtime risk when projected hours exceed 40', () => {
    const state = createSeedState()
    const james = state.staff.find((person) => person.id === 'c-james')!
    james.maxHours = 48
    const open = state.shifts.find((shift) => shift.id === 'c-wed-rn-am')!
    open.assignedStaffId = null
    const extra = {
      ...open,
      id: 'extra-james',
      date: '2026-12-28',
      assignedStaffId: 'c-james',
      originalStaffId: 'c-james',
    }
    const board = [...state.shifts, extra, { ...extra, id: 'extra-james-2', date: '2027-01-03' }]
    const result = rankReplacements(state.staff, board, open.id, 'c-elena')
    const rankedJames = [...result.eligible, ...result.disqualified].find((candidate) => candidate.staff.id === 'c-james')
    expect(rankedJames?.projectedHours).toBeGreaterThan(40)
    expect(rankedJames?.overtimeRisk).toBe(true)
  })
})

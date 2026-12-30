import { describe, expect, it } from 'vitest'
import { evaluateAssignment, isAvailableFor, weeklyHours } from './constraints'
import { createSeedState } from './seed'

describe('constraint rules', () => {
  const state = createSeedState()
  const maria = state.staff.find((person) => person.id === 'c-maria')!
  const james = state.staff.find((person) => person.id === 'c-james')!
  const elena = state.staff.find((person) => person.id === 'c-elena')!
  const tuesdayMorning = state.shifts.find((shift) => shift.id === 'c-tue-rn-am')!

  it('enforces weekly availability windows', () => {
    expect(isAvailableFor(maria, tuesdayMorning)).toBe(true)
    expect(isAvailableFor(elena, tuesdayMorning)).toBe(false)
  })

  it('blocks overlapping assignments', () => {
    const failures = evaluateAssignment(maria, tuesdayMorning, state.shifts, { absentStaffId: null })
    expect(failures.some((failure) => failure.code === 'already_assigned')).toBe(true)
  })

  it('enforces minimum rest between a morning opening and an evening shift', () => {
    const open = { ...tuesdayMorning, assignedStaffId: null }
    const board = state.shifts.map((shift) => (shift.id === open.id ? open : shift))
    const failures = evaluateAssignment(james, open, board, { absentStaffId: 'c-maria' })
    expect(failures.some((failure) => failure.code === 'rest')).toBe(true)
  })

  it('enforces the weekly max-hours cap', () => {
    const capped = { ...james, maxHours: 8 }
    const open = { ...tuesdayMorning, assignedStaffId: null }
    const board = state.shifts.map((shift) => (shift.id === open.id ? open : shift))
    const failures = evaluateAssignment(capped, open, board, { absentStaffId: 'c-maria' })
    expect(failures.some((failure) => failure.code === 'max_hours')).toBe(true)
    expect(weeklyHours(state.shifts, 'c-james')).toBeGreaterThan(0)
  })

  it('rejects a role mismatch', () => {
    const chris = state.staff.find((person) => person.id === 'c-chris')!
    const open = { ...tuesdayMorning, assignedStaffId: null }
    const failures = evaluateAssignment(chris, open, state.shifts, { absentStaffId: 'c-maria' })
    expect(failures.some((failure) => failure.code === 'role')).toBe(true)
  })
})

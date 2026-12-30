import { describe, expect, it } from 'vitest'
import { parseCallOutMessage } from './parseMessage'
import { createSeedState } from './seed'

describe('plain-language call-out parser', () => {
  const state = createSeedState()
  const clinicStaff = state.staff.filter((person) => person.teamId === 'clinic')
  const clinicShifts = state.shifts.filter((shift) => shift.teamId === 'clinic')

  it('parses "Maria can\'t make Tuesday 7-3"', () => {
    const result = parseCallOutMessage(
      "Maria can't make Tuesday 7-3",
      clinicStaff,
      clinicShifts,
      state.weekStart,
    )
    expect(result.ok).toBe(true)
    expect(result.staffId).toBe('c-maria')
    expect(result.shiftId).toBe('c-tue-rn-am')
    expect(result.date).toBe('2026-12-29')
  })

  it('accepts full names, 24-hour times, and ISO dates', () => {
    const result = parseCallOutMessage(
      'Elena Vasquez cannot work 2026-12-31 07:00-15:00',
      clinicStaff,
      clinicShifts,
      state.weekStart,
    )
    expect(result.ok).toBe(true)
    expect(result.shiftId).toBe('c-thu-rn-am')
  })

  it('asks for a time range when a person has two shifts that day', () => {
    const extra = {
      ...clinicShifts.find((shift) => shift.id === 'c-sat-rn-pm')!,
      id: 'c-sat-rn-am-priya',
      start: '07:00',
      end: '15:00',
    }
    const result = parseCallOutMessage(
      'Priya is out Saturday',
      clinicStaff,
      [...clinicShifts, extra],
      state.weekStart,
    )
    expect(result.ok).toBe(false)
    expect(result.errors.join(' ')).toMatch(/time range/)
  })

  it('returns a useful error when the name is missing', () => {
    const result = parseCallOutMessage('someone cannot work Tuesday 7-3', clinicStaff, clinicShifts, state.weekStart)
    expect(result.ok).toBe(false)
    expect(result.errors.join(' ')).toMatch(/staff name/)
  })
})

import { describe, expect, it } from 'vitest'
import { articleForRole, withRoleArticle } from './grammar'
import { evaluateAssignment } from './constraints'
import { createSeedState } from './seed'

describe('role articles', () => {
  it('uses an before vowel-sound role abbreviations', () => {
    expect(articleForRole('RN')).toBe('an')
    expect(articleForRole('MA')).toBe('an')
    expect(withRoleArticle('RN')).toBe('an RN')
    expect(withRoleArticle('MA')).toBe('an MA')
  })

  it('keeps a before consonant-sound words and non-abbreviation roles', () => {
    expect(articleForRole('Cook')).toBe('a')
    expect(articleForRole('Server')).toBe('a')
    expect(articleForRole('Host')).toBe('a')
    expect(articleForRole('Front Desk')).toBe('a')
  })

  it('writes disqualification reasons with the correct article', () => {
    const state = createSeedState()
    const chris = state.staff.find((person) => person.id === 'c-chris')!
    const tuesdayMorning = { ...state.shifts.find((shift) => shift.id === 'c-tue-rn-am')!, assignedStaffId: null }
    const failures = evaluateAssignment(chris, tuesdayMorning, state.shifts, { absentStaffId: 'c-maria' })
    const roleFailure = failures.find((failure) => failure.code === 'role')
    expect(roleFailure?.reason).toBe('Chris Nguyen is an MA, but this shift needs an RN.')
  })
})

import { describe, expect, it } from 'vitest'
import { buildFairnessSummary } from './fairness'
import { createSeedState } from './seed'

describe('fairness summary', () => {
  it('computes hours, overtime risk, and extra-shift totals for the clinic', () => {
    const state = createSeedState()
    const summary = buildFairnessSummary(state.staff, state.shifts, 'clinic')
    expect(summary.rows).toHaveLength(12)
    expect(summary.totalHours).toBeGreaterThan(0)
    expect(summary.hoursSpread).toBeGreaterThanOrEqual(0)
    expect(summary.rows.every((row) => row.hours <= row.maxHours + 8)).toBe(true)
    const james = summary.rows.find((row) => row.staff.id === 'c-james')
    expect(james?.extraShifts).toBe(3)
  })
})

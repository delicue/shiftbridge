import { describe, expect, it } from 'vitest'
import { parseScheduleCsv, shiftsToCsv } from './csv'
import { CLINIC_STAFF, createSeedState } from './seed'

describe('CSV schedule parsing', () => {
  it('parses a valid weekly clinic CSV', () => {
    const csv = `date,start,end,role,staff_name
2026-12-29,07:00,15:00,RN,Maria Santos
2026-12-29,15:00,23:00,RN,James Okonkwo`
    const result = parseScheduleCsv(csv, CLINIC_STAFF)
    expect(result.ok).toBe(true)
    expect(result.shifts).toHaveLength(2)
    expect(result.shifts[0].assignedStaffId).toBe('c-maria')
  })

  it('reports missing columns, bad times, and unknown staff', () => {
    expect(parseScheduleCsv('date,start\n2026-12-29,07:00', CLINIC_STAFF).ok).toBe(false)
    const bad = parseScheduleCsv(
      `date,start,end,role,staff_name
2026-12-29,25:00,15:00,RN,Maria Santos
2026-12-29,07:00,15:00,RN,Nobody Here
2026-12-29,07:00,15:00,Cook,Maria Santos`,
      CLINIC_STAFF,
    )
    expect(bad.ok).toBe(false)
    expect(bad.errors.join(' ')).toMatch(/invalid start time/)
    expect(bad.errors.join(' ')).toMatch(/unknown staff/)
    expect(bad.errors.join(' ')).toMatch(/unknown role|not Cook/)
  })

  it('round-trips seeded clinic shifts through CSV', () => {
    const state = createSeedState()
    const clinicShifts = state.shifts.filter((shift) => shift.teamId === 'clinic')
    const csv = shiftsToCsv(clinicShifts, state.staff)
    const parsed = parseScheduleCsv(csv, state.staff.filter((person) => person.teamId === 'clinic'))
    expect(parsed.ok).toBe(true)
    expect(parsed.shifts).toHaveLength(clinicShifts.length)
  })
})

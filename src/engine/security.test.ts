import { describe, expect, it } from 'vitest'
import { parseScheduleCsv, shiftsToCsv } from './csv'
import { escapeCsvCell } from './csvEscape'
import { parseCallOutMessage } from './parseMessage'
import { isAppState } from './schema'
import { CLINIC_STAFF, createSeedState } from './seed'

const XSS = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', 'javascript:alert(1)']

describe('hostile input handling', () => {
  it('treats XSS payloads in CSV cells as inert rejected text', () => {
    for (const payload of XSS) {
      const result = parseScheduleCsv(
        `date,start,end,role,staff_name\n2026-12-29,07:00,15:00,RN,${payload}`,
        CLINIC_STAFF,
      )
      expect(result.ok).toBe(false)
      expect(result.errors.join(' ')).toContain(payload)
      expect(result.shifts).toHaveLength(0)
    }
  })

  it('escapes formula-injection prefixes on CSV export', () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()")
    const state = createSeedState()
    const staff = state.staff.map((person) =>
      person.id === 'c-maria' ? { ...person, name: '=HYPERLINK("http://evil")' } : person,
    )
    const csv = shiftsToCsv(
      state.shifts.filter((shift) => shift.assignedStaffId === 'c-maria').slice(0, 1),
      staff,
    )
    expect(csv).toContain("'=HYPERLINK")
  })

  it('rejects oversized CSV text and call-out messages', () => {
    const huge = `date,start,end,role,staff_name\n${'x'.repeat(200_001)}`
    expect(parseScheduleCsv(huge, CLINIC_STAFF).errors[0]).toMatch(/too large/)
    const state = createSeedState()
    const result = parseCallOutMessage(
      `Maria can't make Tuesday 7-3 ${'x'.repeat(300)}`,
      state.staff,
      state.shifts,
      state.weekStart,
    )
    expect(result.ok).toBe(false)
  })

  it('accepts a valid seed snapshot and rejects tampered persisted state', () => {
    const seed = createSeedState()
    expect(isAppState(seed)).toBe(true)
    expect(isAppState({ ...seed, version: 2 })).toBe(false)
    expect(isAppState(null)).toBe(false)
  })
})

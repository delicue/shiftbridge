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

  it('rejects XSS payloads used as roles', () => {
    const result = parseScheduleCsv(
      'date,start,end,role,staff_name\n2026-12-29,07:00,15:00,<script>alert(1)</script>,Maria Santos',
      CLINIC_STAFF,
    )
    expect(result.ok).toBe(false)
    expect(result.errors.join(' ')).toMatch(/unknown role/)
  })

  it('does not execute or accept XSS call-out messages as a match', () => {
    const state = createSeedState()
    for (const payload of XSS) {
      const result = parseCallOutMessage(
        `${payload} can't make Tuesday 7-3`,
        state.staff.filter((person) => person.teamId === 'clinic'),
        state.shifts.filter((shift) => shift.teamId === 'clinic'),
        state.weekStart,
      )
      expect(result.ok).toBe(false)
    }
  })

  it('escapes formula-injection prefixes on CSV export', () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()")
    expect(escapeCsvCell('+1+1')).toBe("'+1+1")
    expect(escapeCsvCell('-2+3')).toBe("'-2+3")
    expect(escapeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)")
    expect(escapeCsvCell('\t=1+1')).toBe("'\t=1+1")
    expect(escapeCsvCell('\r=1+1')).toBe('"\'\r=1+1"')

    const state = createSeedState()
    const staff = state.staff.map((person) =>
      person.id === 'c-maria' ? { ...person, name: '=HYPERLINK("http://evil")' } : person,
    )
    const csv = shiftsToCsv(
      state.shifts.filter((shift) => shift.assignedStaffId === 'c-maria').slice(0, 1),
      staff,
    )
    expect(csv).toContain("'=HYPERLINK")
    expect(csv).not.toMatch(/(^|,)=HYPERLINK/)
  })

  it('rejects oversized CSV text and too many rows with a friendly error', () => {
    const huge = `date,start,end,role,staff_name\n${'x'.repeat(200_001)}`
    expect(parseScheduleCsv(huge, CLINIC_STAFF).errors[0]).toMatch(/too large/)

    const rows = Array.from({ length: 401 }, () => '2026-12-29,07:00,15:00,RN,Maria Santos').join('\n')
    const many = parseScheduleCsv(`date,start,end,role,staff_name\n${rows}`, CLINIC_STAFF)
    expect(many.ok).toBe(false)
    expect(many.errors[0]).toMatch(/too many rows/)
  })

  it('handles BOM, CRLF, unicode, and malformed rows', () => {
    const csv = '\uFEFFdate,start,end,role,staff_name\r\n2026-12-29,07:00,15:00,RN,María Santos\r\nnot-a-row\r\n'
    const result = parseScheduleCsv(csv, CLINIC_STAFF)
    expect(result.ok).toBe(false)
    expect(result.errors.join(' ')).toMatch(/unknown staff|invalid date/)
  })

  it('rejects oversized call-out messages', () => {
    const state = createSeedState()
    const result = parseCallOutMessage(
      `Maria can't make Tuesday 7-3 ${'x'.repeat(300)}`,
      state.staff,
      state.shifts,
      state.weekStart,
    )
    expect(result.ok).toBe(false)
    expect(result.errors[0]).toMatch(/too long/)
  })

  it('accepts a valid seed snapshot and rejects tampered persisted state', () => {
    const seed = createSeedState()
    expect(isAppState(seed)).toBe(true)
    expect(isAppState({ ...seed, version: 2 })).toBe(false)
    expect(isAppState({ ...seed, staff: 'nope' })).toBe(false)
    expect(isAppState({ ...seed, staff: [{ ...seed.staff[0], role: '<script>' }] })).toBe(false)
    expect(isAppState(null)).toBe(false)
  })
})

import { csvRow } from './csvEscape'
import { withRoleArticle } from './grammar'
import { clip, MAX_CSV_CELL, MAX_CSV_CHARS, MAX_CSV_ROWS } from './limits'
import { ALL_ROLES, type CsvParseResult, type Role, type Shift, type StaffMember } from './types'
import { isValidDate, parseTimeToMinutes } from './time'

function splitCsvLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (char === ',' && !quoted) {
      cells.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  cells.push(current.trim())
  return cells
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '_')
}

export function parseScheduleCsv(text: string, staff: StaffMember[]): CsvParseResult {
  const errors: string[] = []
  if (text.length > MAX_CSV_CHARS) {
    return { ok: false, shifts: [], errors: ['CSV is too large. Use a file under 200 KB.'] }
  }

  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (lines.length === 0) {
    return { ok: false, shifts: [], errors: ['CSV is empty.'] }
  }
  if (lines.length - 1 > MAX_CSV_ROWS) {
    return { ok: false, shifts: [], errors: [`CSV has too many rows. The limit is ${MAX_CSV_ROWS} shifts.`] }
  }

  const header = splitCsvLine(lines[0]).map(normalizeHeader)
  const required = ['date', 'start', 'end', 'role', 'staff_name']
  for (const column of required) {
    if (!header.includes(column)) {
      errors.push(`Missing required column: ${column}.`)
    }
  }
  if (errors.length > 0) {
    return { ok: false, shifts: [], errors }
  }

  const indexOf = (column: string) => header.indexOf(column)
  const shifts: CsvParseResult['shifts'] = []

  lines.slice(1).forEach((line, rowIndex) => {
    const rowNumber = rowIndex + 2
    const cells = splitCsvLine(line)
    const date = cells[indexOf('date')] ?? ''
    const start = cells[indexOf('start')] ?? ''
    const end = cells[indexOf('end')] ?? ''
    const role = cells[indexOf('role')] ?? ''
    const staffName = cells[indexOf('staff_name')] ?? ''

    if ([date, start, end, role, staffName].some((cell) => cell.length > MAX_CSV_CELL)) {
      errors.push(`Row ${rowNumber}: a cell is longer than ${MAX_CSV_CELL} characters.`)
      return
    }

    if (!isValidDate(date)) errors.push(`Row ${rowNumber}: invalid date "${clip(date)}".`)
    if (parseTimeToMinutes(start) === null) errors.push(`Row ${rowNumber}: invalid start time "${clip(start)}".`)
    if (parseTimeToMinutes(end) === null) errors.push(`Row ${rowNumber}: invalid end time "${clip(end)}".`)
    if (!ALL_ROLES.includes(role as Role)) errors.push(`Row ${rowNumber}: unknown role "${clip(role)}".`)

    const person = staff.find((member) => member.name.toLowerCase() === staffName.toLowerCase())
    if (!person) {
      errors.push(`Row ${rowNumber}: unknown staff name "${clip(staffName)}".`)
    } else if (person.role !== role) {
      errors.push(`Row ${rowNumber}: ${person.name} is ${withRoleArticle(person.role)}, not ${role}.`)
    }

    if (person && isValidDate(date) && parseTimeToMinutes(start) !== null && parseTimeToMinutes(end) !== null && ALL_ROLES.includes(role as Role) && person.role === role) {
      shifts.push({
        date,
        start: start.padStart(5, '0'),
        end: end.padStart(5, '0'),
        role: role as Role,
        assignedStaffId: person.id,
      })
    }
  })

  return { ok: errors.length === 0, shifts, errors }
}

export function shiftsToCsv(shifts: Shift[], staff: StaffMember[]): string {
  const header = 'date,start,end,role,staff_name'
  const rows = shifts
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id))
    .map((shift) => {
      const person = staff.find((member) => member.id === shift.assignedStaffId)
      return csvRow([shift.date, shift.start, shift.end, shift.role, person?.name ?? ''])
    })
  return [header, ...rows].join('\n')
}

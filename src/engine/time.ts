import type { Shift, TimeRange, Weekday } from './types'

const TIME_RE = /^(\d{1,2}):(\d{2})$/
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseTimeToMinutes(value: string): number | null {
  const match = TIME_RE.exec(value.trim())
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return hours * 60 + minutes
}

export function minutesToTime(total: number): string {
  const normalized = ((total % (24 * 60)) + 24 * 60) % (24 * 60)
  const hours = Math.floor(normalized / 60)
  const minutes = normalized % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function isValidDate(value: string): boolean {
  const match = DATE_RE.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function weekdayOf(date: string): Weekday {
  const [year, month, day] = date.split('-').map(Number)
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return ((utcDay + 6) % 7) as Weekday
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1, day + days))
  return next.toISOString().slice(0, 10)
}

export function mondayOf(date: string): string {
  return addDays(date, -weekdayOf(date))
}

export function weekDates(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
}

export function shiftStartMs(shift: TimeRange): number {
  const start = parseTimeToMinutes(shift.start) ?? 0
  return Date.parse(`${shift.date}T00:00:00Z`) + start * 60_000
}

export function shiftEndMs(shift: TimeRange): number {
  const start = parseTimeToMinutes(shift.start) ?? 0
  const end = parseTimeToMinutes(shift.end) ?? 0
  const endDate = end <= start ? addDays(shift.date, 1) : shift.date
  return Date.parse(`${endDate}T00:00:00Z`) + end * 60_000
}

export function durationHours(shift: TimeRange): number {
  return (shiftEndMs(shift) - shiftStartMs(shift)) / 3_600_000
}

export function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return shiftStartMs(a) < shiftEndMs(b) && shiftStartMs(b) < shiftEndMs(a)
}

export function restHoursBetween(earlier: TimeRange, later: TimeRange): number {
  return (shiftStartMs(later) - shiftEndMs(earlier)) / 3_600_000
}

export function formatShiftLabel(shift: Pick<Shift, 'date' | 'start' | 'end' | 'role'>): string {
  return `${shift.date} ${shift.start}–${shift.end} ${shift.role}`
}

export function formatDayName(date: string): string {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  return names[weekdayOf(date)]
}

export function compareShifts(a: Shift, b: Shift): number {
  return (
    a.date.localeCompare(b.date) ||
    a.start.localeCompare(b.start) ||
    a.role.localeCompare(b.role) ||
    a.id.localeCompare(b.id)
  )
}

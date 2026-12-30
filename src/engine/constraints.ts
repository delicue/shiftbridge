import { durationHours, formatDayName, parseTimeToMinutes, rangesOverlap, restHoursBetween, weekdayOf } from './time'
import { withRoleArticle } from './grammar'
import type { ConstraintFailure, Shift, StaffMember, TimeRange } from './types'

export function staffShifts(shifts: Shift[], staffId: string, ignoreShiftIds: string[] = []): Shift[] {
  return shifts.filter(
    (shift) => shift.assignedStaffId === staffId && !ignoreShiftIds.includes(shift.id),
  )
}

export function weeklyHours(shifts: Shift[], staffId: string, ignoreShiftIds: string[] = []): number {
  return staffShifts(shifts, staffId, ignoreShiftIds).reduce(
    (sum, shift) => sum + durationHours(shift),
    0,
  )
}

export function isAvailableFor(staff: StaffMember, shift: TimeRange): boolean {
  const day = weekdayOf(shift.date)
  const start = parseTimeToMinutes(shift.start)
  const end = parseTimeToMinutes(shift.end)
  if (start === null || end === null) return false
  const overnight = end <= start
  return staff.availability.some((window) => {
    if (window.day !== day) return false
    const windowStart = parseTimeToMinutes(window.start)
    const windowEnd = parseTimeToMinutes(window.end)
    if (windowStart === null || windowEnd === null) return false
    if (overnight) {
      return windowStart <= start && windowEnd >= end && windowEnd <= windowStart
    }
    if (windowEnd <= windowStart) {
      return start >= windowStart
    }
    return start >= windowStart && end <= windowEnd
  })
}

export function evaluateAssignment(
  staff: StaffMember,
  target: Shift,
  allShifts: Shift[],
  options: { absentStaffId?: string | null; ignoreShiftIds?: string[] } = {},
): ConstraintFailure[] {
  const failures: ConstraintFailure[] = []
  const ignoreShiftIds = options.ignoreShiftIds ?? []

  if (options.absentStaffId && staff.id === options.absentStaffId) {
    failures.push({ code: 'absent', reason: `${staff.name} is the person who called out.` })
  }

  if (staff.role !== target.role) {
    failures.push({
      code: 'role',
      reason: `${staff.name} is ${withRoleArticle(staff.role)}, but this shift needs ${withRoleArticle(target.role)}.`,
    })
  }

  if (target.assignedStaffId === staff.id) {
    failures.push({
      code: 'already_assigned',
      reason: `${staff.name} is already assigned to this shift.`,
    })
  }

  if (!isAvailableFor(staff, target)) {
    failures.push({
      code: 'availability',
      reason: `${staff.name} is not available on ${formatDayName(target.date)} ${target.start}–${target.end}.`,
    })
  }

  const current = staffShifts(allShifts, staff.id, ignoreShiftIds)
  for (const existing of current) {
    if (existing.id === target.id) continue
    if (rangesOverlap(existing, target)) {
      failures.push({
        code: 'overlap',
        reason: `${staff.name} already works ${existing.date} ${existing.start}–${existing.end}, which overlaps this shift.`,
      })
    }
  }

  const timeline = [...current.filter((shift) => shift.id !== target.id), target].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
  )
  for (let index = 0; index < timeline.length - 1; index += 1) {
    const earlier = timeline[index]
    const later = timeline[index + 1]
    if (rangesOverlap(earlier, later)) continue
    const rest = restHoursBetween(earlier, later)
    if (rest < staff.minRestHours) {
      failures.push({
        code: 'rest',
        reason: `${staff.name} would have only ${rest.toFixed(1)}h rest between ${earlier.date} ${earlier.start}–${earlier.end} and ${later.date} ${later.start}–${later.end}; ${staff.minRestHours}h is required.`,
      })
    }
  }

  const projected = weeklyHours(allShifts, staff.id, ignoreShiftIds) +
    (target.assignedStaffId === staff.id ? 0 : durationHours(target))
  if (projected > staff.maxHours) {
    failures.push({
      code: 'max_hours',
      reason: `${staff.name} would reach ${projected.toFixed(1)}h this week, above the ${staff.maxHours}h cap.`,
    })
  }

  return failures
}

export function restBufferHours(staff: StaffMember, target: Shift, allShifts: Shift[], ignoreShiftIds: string[] = []): number {
  const current = staffShifts(allShifts, staff.id, ignoreShiftIds).filter((shift) => shift.id !== target.id)
  if (current.length === 0) return staff.minRestHours + 8
  let minRest = Number.POSITIVE_INFINITY
  for (const existing of current) {
    if (rangesOverlap(existing, target)) return 0
    const rest =
      restHoursBetween(existing, target) >= 0
        ? restHoursBetween(existing, target)
        : restHoursBetween(target, existing)
    minRest = Math.min(minRest, rest)
  }
  return minRest
}

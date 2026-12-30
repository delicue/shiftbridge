import { ALL_ROLES, type AppState, type AuditEntry, type AvailabilityWindow, type Role, type Shift, type StaffMember, type SwapOffer, type TeamId } from './types'
import { isValidDate, parseTimeToMinutes } from './time'
import { MAX_AUDIT, MAX_SHIFTS, MAX_STAFF, MAX_SWAPS } from './limits'

const TEAMS: TeamId[] = ['clinic', 'restaurant']
const ID_RE = /^[A-Za-z0-9._:-]{1,80}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isTeam(value: unknown): value is TeamId {
  return typeof value === 'string' && TEAMS.includes(value as TeamId)
}

function isRole(value: unknown): value is Role {
  return typeof value === 'string' && ALL_ROLES.includes(value as Role)
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && ID_RE.test(value)
}

function isText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length <= max
}

function isWindow(value: unknown): value is AvailabilityWindow {
  if (!isRecord(value)) return false
  return (
    typeof value.day === 'number' &&
    Number.isInteger(value.day) &&
    value.day >= 0 &&
    value.day <= 6 &&
    typeof value.start === 'string' &&
    typeof value.end === 'string' &&
    parseTimeToMinutes(value.start) !== null &&
    parseTimeToMinutes(value.end) !== null
  )
}

function isStaff(value: unknown): value is StaffMember {
  if (!isRecord(value)) return false
  return (
    isId(value.id) &&
    isText(value.name, 80) &&
    isRole(value.role) &&
    isTeam(value.teamId) &&
    typeof value.maxHours === 'number' &&
    Number.isFinite(value.maxHours) &&
    typeof value.minRestHours === 'number' &&
    Number.isFinite(value.minRestHours) &&
    typeof value.recentExtraShifts === 'number' &&
    Number.isFinite(value.recentExtraShifts) &&
    Array.isArray(value.availability) &&
    value.availability.length <= 21 &&
    value.availability.every(isWindow)
  )
}

function isShift(value: unknown): value is Shift {
  if (!isRecord(value)) return false
  return (
    isId(value.id) &&
    isTeam(value.teamId) &&
    typeof value.date === 'string' &&
    isValidDate(value.date) &&
    typeof value.start === 'string' &&
    typeof value.end === 'string' &&
    parseTimeToMinutes(value.start) !== null &&
    parseTimeToMinutes(value.end) !== null &&
    isRole(value.role) &&
    (value.assignedStaffId === null || isId(value.assignedStaffId)) &&
    (value.originalStaffId === null || isId(value.originalStaffId))
  )
}

function isSwap(value: unknown): value is SwapOffer {
  if (!isRecord(value)) return false
  return (
    isId(value.id) &&
    isTeam(value.teamId) &&
    isId(value.fromStaffId) &&
    isId(value.fromShiftId) &&
    isId(value.toStaffId) &&
    (value.toShiftId === null || isId(value.toShiftId)) &&
    isText(value.note, 280) &&
    (value.status === 'pending' || value.status === 'approved' || value.status === 'declined') &&
    isText(value.createdAt, 40)
  )
}

function isAudit(value: unknown): value is AuditEntry {
  if (!isRecord(value)) return false
  return (
    isId(value.id) &&
    isTeam(value.teamId) &&
    isText(value.timestamp, 40) &&
    isText(value.actor, 80) &&
    isText(value.action, 40) &&
    isText(value.details, 400)
  )
}

export function isAppState(value: unknown): value is AppState {
  if (!isRecord(value)) return false
  return (
    value.version === 1 &&
    isTeam(value.activeTeamId) &&
    typeof value.weekStart === 'string' &&
    isValidDate(value.weekStart) &&
    Array.isArray(value.staff) &&
    value.staff.length > 0 &&
    value.staff.length <= MAX_STAFF &&
    value.staff.every(isStaff) &&
    Array.isArray(value.shifts) &&
    value.shifts.length <= MAX_SHIFTS &&
    value.shifts.every(isShift) &&
    Array.isArray(value.swaps) &&
    value.swaps.length <= MAX_SWAPS &&
    value.swaps.every(isSwap) &&
    Array.isArray(value.audit) &&
    value.audit.length <= MAX_AUDIT &&
    value.audit.every(isAudit)
  )
}

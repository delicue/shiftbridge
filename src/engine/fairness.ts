import { weeklyHours } from './constraints'
import { durationHours } from './time'
import { OVERTIME_HOURS, type Shift, type StaffMember } from './types'

export interface FairnessRow {
  staff: StaffMember
  hours: number
  maxHours: number
  overtimeRisk: boolean
  extraShifts: number
  assignedShifts: number
}

export interface FairnessSummary {
  rows: FairnessRow[]
  totalHours: number
  overtimeCount: number
  extraShiftTotal: number
  hoursSpread: number
}

export function extraShiftsFor(staff: StaffMember, shifts: Shift[]): number {
  const pickups = shifts.filter(
    (shift) => shift.assignedStaffId === staff.id && shift.originalStaffId && shift.originalStaffId !== staff.id,
  ).length
  return staff.recentExtraShifts + pickups
}

export function buildFairnessSummary(staffList: StaffMember[], shifts: Shift[], teamId: StaffMember['teamId']): FairnessSummary {
  const rows = staffList
    .filter((person) => person.teamId === teamId)
    .map((person) => {
      const hours = weeklyHours(shifts, person.id)
      return {
        staff: person,
        hours,
        maxHours: person.maxHours,
        overtimeRisk: hours > OVERTIME_HOURS,
        extraShifts: extraShiftsFor(person, shifts),
        assignedShifts: shifts.filter((shift) => shift.assignedStaffId === person.id).length,
      }
    })
    .sort((a, b) => b.hours - a.hours || a.staff.name.localeCompare(b.staff.name))

  const hours = rows.map((row) => row.hours)
  const totalHours = hours.reduce((sum, value) => sum + value, 0)
  const hoursSpread = hours.length ? Math.max(...hours) - Math.min(...hours) : 0

  return {
    rows,
    totalHours,
    overtimeCount: rows.filter((row) => row.overtimeRisk).length,
    extraShiftTotal: rows.reduce((sum, row) => sum + row.extraShifts, 0),
    hoursSpread,
  }
}

export function shiftHours(shift: Shift): number {
  return durationHours(shift)
}

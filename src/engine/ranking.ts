import { evaluateAssignment, restBufferHours, weeklyHours } from './constraints'
import { withRoleArticle } from './grammar'
import { durationHours } from './time'
import { OVERTIME_HOURS, type RankedCandidate, type RankingResult, type Shift, type StaffMember } from './types'

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

export function scoreCandidate(
  staff: StaffMember,
  shift: Shift,
  shifts: Shift[],
): RankedCandidate['breakdown'] {
  const currentHours = weeklyHours(shifts, staff.id)
  const projected = currentHours + durationHours(shift)
  const restBuffer = restBufferHours(staff, shift, shifts)
  const roleMatch = staff.role === shift.role ? 1 : 0
  const availability = 1
  const restScore = clamp01((restBuffer - staff.minRestHours) / 12)
  const hoursHeadroom = clamp01((staff.maxHours - projected) / staff.maxHours)
  const overtimeRisk = projected > OVERTIME_HOURS ? clamp01((projected - OVERTIME_HOURS) / 8) : 0
  const fairness = 1 / (1 + staff.recentExtraShifts)
  const total =
    roleMatch * 30 +
    availability * 15 +
    restScore * 15 +
    hoursHeadroom * 15 +
    (1 - overtimeRisk) * 10 +
    fairness * 15

  return {
    roleMatch,
    availability,
    restBuffer: restScore,
    hoursHeadroom,
    overtimeRisk,
    fairness,
    total: Number(total.toFixed(2)),
  }
}

export function explainEligible(staff: StaffMember, shift: Shift, shifts: Shift[], breakdown: NonNullable<RankedCandidate['breakdown']>): string[] {
  const currentHours = weeklyHours(shifts, staff.id)
  const projected = currentHours + durationHours(shift)
  const restBuffer = restBufferHours(staff, shift, shifts)
  const reasons = [
    `Role match: ${staff.name} is ${withRoleArticle(staff.role)}.`,
    `Available for ${shift.date} ${shift.start}–${shift.end}.`,
    `Rest buffer is ${restBuffer.toFixed(1)}h (minimum ${staff.minRestHours}h).`,
    `Hours would go from ${currentHours.toFixed(1)}h to ${projected.toFixed(1)}h (cap ${staff.maxHours}h).`,
  ]
  if (projected > OVERTIME_HOURS) {
    reasons.push(`Overtime risk: projected hours exceed ${OVERTIME_HOURS}h.`)
  } else {
    reasons.push(`No overtime: projected hours stay at or under ${OVERTIME_HOURS}h.`)
  }
  reasons.push(
    staff.recentExtraShifts === 0
      ? 'Fairness: no recent extra shifts, so this pickup is well distributed.'
      : `Fairness: ${staff.recentExtraShifts} recent extra shift${staff.recentExtraShifts === 1 ? '' : 's'}; score ${breakdown.fairness.toFixed(2)}.`,
  )
  return reasons
}

export function rankReplacements(
  staffList: StaffMember[],
  shifts: Shift[],
  shiftId: string,
  absentStaffId: string | null,
): RankingResult {
  const shift = shifts.find((item) => item.id === shiftId)
  if (!shift) {
    throw new Error(`Unknown shift ${shiftId}`)
  }

  const teamStaff = staffList
    .filter((person) => person.teamId === shift.teamId)
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id))

  const ranked: RankedCandidate[] = teamStaff.map((person) => {
    const failures = evaluateAssignment(person, shift, shifts, { absentStaffId })
    const projectedHours = weeklyHours(shifts, person.id) + (person.id === shift.assignedStaffId ? 0 : durationHours(shift))
    if (failures.length > 0) {
      return {
        staff: person,
        eligible: false,
        score: 0,
        breakdown: null,
        reasons: [],
        disqualifyReasons: failures.map((failure) => failure.reason),
        projectedHours,
        overtimeRisk: projectedHours > OVERTIME_HOURS,
      }
    }
    const breakdown = scoreCandidate(person, shift, shifts)
    return {
      staff: person,
      eligible: true,
      score: breakdown!.total,
      breakdown,
      reasons: explainEligible(person, shift, shifts, breakdown!),
      disqualifyReasons: [],
      projectedHours,
      overtimeRisk: projectedHours > OVERTIME_HOURS,
    }
  })

  const eligible = ranked
    .filter((candidate) => candidate.eligible)
    .sort((a, b) => b.score - a.score || a.staff.id.localeCompare(b.staff.id))
  const disqualified = ranked
    .filter((candidate) => !candidate.eligible)
    .sort((a, b) => a.staff.name.localeCompare(b.staff.name))

  return { shift, absentStaffId, eligible, disqualified }
}

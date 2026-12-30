import { evaluateAssignment } from './constraints'
import { compareShifts, formatShiftLabel } from './time'
import { rankReplacements, scoreCandidate } from './ranking'
import type { Shift, StaffMember, SwapChain, SwapChainStep } from './types'

function cloneShifts(shifts: Shift[]): Shift[] {
  return shifts.map((shift) => ({ ...shift }))
}

function assign(shifts: Shift[], shiftId: string, staffId: string | null): void {
  const shift = shifts.find((item) => item.id === shiftId)
  if (shift) shift.assignedStaffId = staffId
}

function canTake(
  staff: StaffMember,
  target: Shift,
  shifts: Shift[],
  absentStaffId: string | null,
  ignoreShiftIds: string[] = [],
): boolean {
  return evaluateAssignment(staff, target, shifts, { absentStaffId, ignoreShiftIds }).length === 0
}

function staffById(staffList: StaffMember[], id: string): StaffMember {
  const person = staffList.find((item) => item.id === id)
  if (!person) throw new Error(`Unknown staff ${id}`)
  return person
}

function teamStaff(staffList: StaffMember[], teamId: Shift['teamId']): StaffMember[] {
  return staffList.filter((person) => person.teamId === teamId).sort((a, b) => a.id.localeCompare(b.id))
}

function assignedShifts(shifts: Shift[], staffId: string): Shift[] {
  return shifts.filter((shift) => shift.assignedStaffId === staffId).sort(compareShifts)
}

function step(
  staff: StaffMember,
  toShift: Shift,
  fromShift: Shift | null,
  explanation: string,
): SwapChainStep {
  return {
    staffId: staff.id,
    staffName: staff.name,
    fromShiftId: fromShift?.id ?? null,
    toShiftId: toShift.id,
    explanation,
  }
}

export function findSwapChains(
  staffList: StaffMember[],
  shifts: Shift[],
  openShiftId: string,
  absentStaffId: string | null,
): SwapChain[] {
  const open = shifts.find((shift) => shift.id === openShiftId)
  if (!open) throw new Error(`Unknown shift ${openShiftId}`)

  const ranking = rankReplacements(staffList, shifts, openShiftId, absentStaffId)
  if (ranking.eligible.length > 0) {
    return []
  }

  const people = teamStaff(staffList, open.teamId)
  const chains: SwapChain[] = []

  for (const cover of people) {
    if (cover.id === absentStaffId) continue
    if (cover.role !== open.role) continue

    for (const vacated of assignedShifts(shifts, cover.id)) {
      const afterDrop = cloneShifts(shifts)
      assign(afterDrop, vacated.id, null)
      assign(afterDrop, open.id, null)
      if (!canTake(cover, open, afterDrop, absentStaffId, [vacated.id, open.id])) continue

      for (const filler of people) {
        if (filler.id === cover.id || filler.id === absentStaffId) continue
        const fillerBoard = cloneShifts(afterDrop)
        if (!canTake(filler, vacated, fillerBoard, absentStaffId, [open.id])) continue

        const coverScore = scoreCandidate(cover, open, afterDrop)?.total ?? 0
        const fillerScore = scoreCandidate(filler, vacated, fillerBoard)?.total ?? 0
        const steps = [
          step(
            filler,
            vacated,
            null,
            `${filler.name} can take ${cover.name}'s ${formatShiftLabel(vacated)} without breaking role, availability, rest, or hour rules.`,
          ),
          step(
            cover,
            open,
            vacated,
            `${cover.name} cannot take the open ${formatShiftLabel(open)} while still holding ${formatShiftLabel(vacated)}. After that shift is covered, ${cover.name} is eligible.`,
          ),
        ]
        chains.push({
          id: `2-${filler.id}-${vacated.id}-${cover.id}-${open.id}`,
          length: 2,
          steps,
          summary: `${filler.name} covers ${cover.name}'s shift, then ${cover.name} covers the open shift.`,
          score: Number(((coverScore + fillerScore) / 2).toFixed(2)),
        })
      }
    }
  }

  for (const closer of people) {
    if (closer.id === absentStaffId || closer.role !== open.role) continue
    for (const closerShift of assignedShifts(shifts, closer.id)) {
      const afterCloserDrop = cloneShifts(shifts)
      assign(afterCloserDrop, closerShift.id, null)
      assign(afterCloserDrop, open.id, null)
      if (!canTake(closer, open, afterCloserDrop, absentStaffId, [closerShift.id, open.id])) continue

      for (const middle of people) {
        if (middle.id === closer.id || middle.id === absentStaffId) continue
        for (const middleShift of assignedShifts(shifts, middle.id)) {
          const afterMiddleDrop = cloneShifts(afterCloserDrop)
          assign(afterMiddleDrop, middleShift.id, null)
          if (!canTake(middle, closerShift, afterMiddleDrop, absentStaffId, [middleShift.id, open.id])) {
            continue
          }
          if (canTake(middle, closerShift, afterCloserDrop, absentStaffId, [open.id])) {
            continue
          }

          for (const opener of people) {
            if (
              opener.id === middle.id ||
              opener.id === closer.id ||
              opener.id === absentStaffId
            ) {
              continue
            }
            if (!canTake(opener, middleShift, afterMiddleDrop, absentStaffId, [open.id, closerShift.id])) {
              continue
            }

            const steps = [
              step(
                opener,
                middleShift,
                null,
                `${opener.name} starts the chain by taking ${middle.name}'s ${formatShiftLabel(middleShift)}.`,
              ),
              step(
                middle,
                closerShift,
                middleShift,
                `${middle.name} can then leave ${formatShiftLabel(middleShift)} and cover ${closer.name}'s ${formatShiftLabel(closerShift)}.`,
              ),
              step(
                closer,
                open,
                closerShift,
                `${closer.name} is freed from ${formatShiftLabel(closerShift)} and can cover the open ${formatShiftLabel(open)}.`,
              ),
            ]
            chains.push({
              id: `3-${opener.id}-${middleShift.id}-${middle.id}-${closerShift.id}-${closer.id}-${open.id}`,
              length: 3,
              steps,
              summary: `${opener.name} covers ${middle.name}, ${middle.name} covers ${closer.name}, and ${closer.name} covers the open shift.`,
              score: 50,
            })
          }
        }
      }
    }
  }

  const unique = new Map<string, SwapChain>()
  for (const chain of chains) {
    if (!unique.has(chain.id)) unique.set(chain.id, chain)
  }

  return [...unique.values()]
    .sort((a, b) => a.length - b.length || b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, 8)
}

export function applySwapChain(shifts: Shift[], chain: SwapChain): Shift[] {
  const next = cloneShifts(shifts)
  for (const item of chain.steps) {
    if (item.fromShiftId) assign(next, item.fromShiftId, null)
  }
  for (const item of chain.steps) {
    assign(next, item.toShiftId, item.staffId)
  }
  return next
}

export function explainNoDirectCoverage(
  staffList: StaffMember[],
  shifts: Shift[],
  openShiftId: string,
  absentStaffId: string | null,
): string {
  const ranking = rankReplacements(staffList, shifts, openShiftId, absentStaffId)
  if (ranking.eligible.length > 0) {
    return `${ranking.eligible.length} staff member${ranking.eligible.length === 1 ? '' : 's'} can cover this shift directly.`
  }
  const names = ranking.disqualified
    .filter((candidate) => candidate.staff.role === ranking.shift.role)
    .map((candidate) => candidate.staff.name)
  return `No ${ranking.shift.role} can take ${formatShiftLabel(ranking.shift)} without breaking a hard rule. Checked: ${names.join(', ') || 'nobody on this team'}.`
}

export { staffById }

import { computed, reactive, watch } from 'vue'
import {
  applySwapChain,
  buildFairnessSummary,
  createSeedState,
  findSwapChains,
  parseCallOutMessage,
  parseScheduleCsv,
  rankReplacements,
  type AppState,
  type Shift,
  type SwapChain,
  type TeamId,
} from '../engine'
import { loadState, resetState, saveState, snapshot } from '../storage'

const state = reactive<AppState>(typeof localStorage === 'undefined' ? createSeedState() : loadState())

watch(
  state,
  () => {
    saveState(snapshot(state))
  },
  { deep: true },
)

function nowIso(): string {
  return new Date().toISOString()
}

function nextId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`
}

function audit(action: string, details: string, actor = 'Manager'): void {
  state.audit.unshift({
    id: nextId('audit'),
    teamId: state.activeTeamId,
    timestamp: nowIso(),
    actor: actor.slice(0, 80),
    action: action.slice(0, 40),
    details: details.slice(0, 400),
  })
  if (state.audit.length > 300) state.audit.length = 300
}

export function useShiftBridge() {
  const teamStaff = computed(() => state.staff.filter((person) => person.teamId === state.activeTeamId))
  const teamShifts = computed(() =>
    state.shifts
      .filter((shift) => shift.teamId === state.activeTeamId)
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id)),
  )
  const teamSwaps = computed(() => state.swaps.filter((swap) => swap.teamId === state.activeTeamId))
  const teamAudit = computed(() => state.audit.filter((entry) => entry.teamId === state.activeTeamId))
  const fairness = computed(() => buildFairnessSummary(state.staff, state.shifts, state.activeTeamId))

  function staffName(id: string | null | undefined): string {
    return state.staff.find((person) => person.id === id)?.name ?? 'Unassigned'
  }

  function setTeam(teamId: TeamId): void {
    state.activeTeamId = teamId
  }

  function resetDemo(): void {
    const seed = resetState()
    state.activeTeamId = seed.activeTeamId
    state.weekStart = seed.weekStart
    state.staff = seed.staff
    state.shifts = seed.shifts
    state.swaps = seed.swaps
    state.audit = seed.audit
  }

  function importCsv(text: string): { ok: boolean; errors: string[] } {
    const parsed = parseScheduleCsv(text, teamStaff.value)
    if (!parsed.ok) return { ok: false, errors: parsed.errors }
    const importedDates = new Set(parsed.shifts.map((shift) => shift.date))
    state.shifts = state.shifts.filter(
      (shift) => shift.teamId !== state.activeTeamId || !importedDates.has(shift.date),
    )
    parsed.shifts.forEach((row, index) => {
      const created: Shift = {
        id: nextId(`imp-${index}`),
        teamId: state.activeTeamId,
        date: row.date,
        start: row.start,
        end: row.end,
        role: row.role,
        assignedStaffId: row.assignedStaffId,
        originalStaffId: row.assignedStaffId,
      }
      state.shifts.push(created)
    })
    if (parsed.shifts[0]) {
      state.weekStart = parsed.shifts.map((shift) => shift.date).sort()[0]
    }
    audit('import', `Imported ${parsed.shifts.length} shifts from CSV.`)
    return { ok: true, errors: [] }
  }

  function analyzeCallOut(shiftId: string, absentStaffId: string | null) {
    const ranking = rankReplacements(state.staff, state.shifts, shiftId, absentStaffId)
    const chains = ranking.eligible.length === 0 ? findSwapChains(state.staff, state.shifts, shiftId, absentStaffId) : []
    return { ranking, chains }
  }

  function parseMessage(message: string) {
    return parseCallOutMessage(message, teamStaff.value, teamShifts.value, state.weekStart)
  }

  function assignCoverage(shiftId: string, staffId: string, absentStaffId: string | null): void {
    const shift = state.shifts.find((item) => item.id === shiftId)
    const person = state.staff.find((item) => item.id === staffId)
    if (!shift || !person) return
    shift.assignedStaffId = staffId
    person.recentExtraShifts += 1
    audit(
      'coverage',
      `${person.name} covered ${shift.date} ${shift.start}–${shift.end} ${shift.role}${absentStaffId ? ` after ${staffName(absentStaffId)} called out` : ''}.`,
    )
  }

  function applyChain(chain: SwapChain, absentStaffId: string | null): void {
    const next = applySwapChain(state.shifts, chain)
    state.shifts = [
      ...state.shifts.filter((shift) => shift.teamId !== state.activeTeamId),
      ...next.filter((shift) => shift.teamId === state.activeTeamId),
    ]
    for (const step of chain.steps) {
      const person = state.staff.find((item) => item.id === step.staffId)
      if (person) person.recentExtraShifts += 1
    }
    audit(
      'swap-chain',
      `${chain.summary}${absentStaffId ? ` Coverage for ${staffName(absentStaffId)}.` : ''}`,
    )
  }

  function offerSwap(input: {
    fromStaffId: string
    fromShiftId: string
    toStaffId: string
    toShiftId: string | null
    note: string
  }): void {
    const note = input.note.slice(0, 280)
    state.swaps.unshift({
      id: nextId('swap'),
      teamId: state.activeTeamId,
      fromStaffId: input.fromStaffId,
      fromShiftId: input.fromShiftId,
      toStaffId: input.toStaffId,
      toShiftId: input.toShiftId,
      note,
      status: 'pending',
      createdAt: nowIso(),
    })
    if (state.swaps.length > 200) state.swaps.length = 200
    audit('swap-offer', `${staffName(input.fromStaffId)} offered a swap to ${staffName(input.toStaffId)}.`, staffName(input.fromStaffId))
  }

  function decideSwap(swapId: string, decision: 'approved' | 'declined'): void {
    const swap = state.swaps.find((item) => item.id === swapId)
    if (!swap || swap.status !== 'pending') return
    swap.status = decision
    if (decision === 'approved') {
      const fromShift = state.shifts.find((shift) => shift.id === swap.fromShiftId)
      const toShift = swap.toShiftId ? state.shifts.find((shift) => shift.id === swap.toShiftId) : null
      if (fromShift) fromShift.assignedStaffId = swap.toStaffId
      if (toShift) toShift.assignedStaffId = swap.fromStaffId
      audit('swap-approved', `Approved swap: ${staffName(swap.fromStaffId)} ↔ ${staffName(swap.toStaffId)}.`)
    } else {
      audit('swap-declined', `Declined swap offered by ${staffName(swap.fromStaffId)}.`)
    }
  }

  return {
    state,
    teamStaff,
    teamShifts,
    teamSwaps,
    teamAudit,
    fairness,
    staffName,
    setTeam,
    resetDemo,
    importCsv,
    analyzeCallOut,
    parseMessage,
    assignCoverage,
    applyChain,
    offerSwap,
    decideSwap,
  }
}

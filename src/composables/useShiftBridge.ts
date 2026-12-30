import { computed, reactive, ref } from 'vue'
import {
  buildFairnessSummary,
  findSwapChains,
  parseCallOutMessage,
  rankReplacements,
  type AppState,
  type Shift,
  type StaffMember,
  type SwapChain,
} from '../engine'
import { api, ApiError } from '../api'
import { hasPendingLocalImport, markLocalImported, readLocalSnapshot } from '../storage'

export interface SessionUser {
  id: number
  name: string
  email: string
  phone: string | null
  organizations: {
    id: number
    name: string
    slug: string
    role: string
    staffMemberId: string | null
    isManager: boolean
  }[]
}

interface OrgSnapshot {
  organization: { id: number; name: string; slug: string; industry: string; weekStart: string; isDemo: boolean }
  membership: { role: string; staffMemberId: string | null; isManager: boolean }
  importedLocalState: boolean
  staff: StaffMember[]
  shifts: Shift[]
  swaps: AppState['swaps']
  callOuts: { id: string; shiftId: string; staffMemberId: string | null; message: string; status: string; createdAt: string }[]
  coverOffers: { id: string; callOutId: string; shiftId: string; staffMemberId: string; status: string; createdAt: string }[]
  audit: AppState['audit']
}

const user = ref<SessionUser | null>(null)
const loading = ref(false)
const error = ref('')
const activeSlug = ref('')
const pendingImport = ref(false)

const state = reactive<AppState>({
  version: 1,
  activeTeamId: '',
  weekStart: '2026-12-28',
  staff: [],
  shifts: [],
  swaps: [],
  audit: [],
})

const membership = reactive({
  role: 'staff',
  staffMemberId: null as string | null,
  isManager: false,
})

const callOuts = ref<OrgSnapshot['callOuts']>([])
const coverOffers = ref<OrgSnapshot['coverOffers']>([])
const orgName = ref('')

function applySnapshot(snapshot: OrgSnapshot): void {
  orgName.value = snapshot.organization.name
  activeSlug.value = snapshot.organization.slug
  state.activeTeamId = snapshot.organization.slug
  state.weekStart = snapshot.organization.weekStart
  state.staff = snapshot.staff
  state.shifts = snapshot.shifts
  state.swaps = snapshot.swaps
  state.audit = snapshot.audit
  membership.role = snapshot.membership.role
  membership.staffMemberId = snapshot.membership.staffMemberId
  membership.isManager = snapshot.membership.isManager
  callOuts.value = snapshot.callOuts
  coverOffers.value = snapshot.coverOffers
  pendingImport.value = snapshot.membership.isManager && !snapshot.importedLocalState && hasPendingLocalImport()
}

async function refreshUser(): Promise<SessionUser | null> {
  try {
    user.value = await api<SessionUser>('/api/user')
    return user.value
  } catch (err) {
    user.value = null
    if (err instanceof ApiError && err.status === 401) return null
    throw err
  }
}

async function loadOrganization(slug?: string): Promise<void> {
  const next = slug || activeSlug.value || user.value?.organizations[0]?.slug
  if (!next) return
  loading.value = true
  error.value = ''
  try {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${next}`)
    applySnapshot(snapshot)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not load the schedule.'
  } finally {
    loading.value = false
  }
}

export function useShiftBridge() {
  const teamStaff = computed(() => state.staff)
  const teamShifts = computed(() =>
    state.shifts
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id)),
  )
  const visibleShifts = computed(() => {
    if (membership.isManager || !membership.staffMemberId) return teamShifts.value
    return teamShifts.value.filter((shift) => shift.assignedStaffId === membership.staffMemberId)
  })
  const teamSwaps = computed(() => {
    if (membership.isManager || !membership.staffMemberId) return state.swaps
    return state.swaps.filter(
      (swap) => swap.fromStaffId === membership.staffMemberId || swap.toStaffId === membership.staffMemberId,
    )
  })
  const teamAudit = computed(() => state.audit)
  const fairness = computed(() => buildFairnessSummary(state.staff, state.shifts, state.activeTeamId))

  function staffName(id: string | null | undefined): string {
    return state.staff.find((person) => person.id === id)?.name ?? 'Unassigned'
  }

  async function login(email: string, password: string): Promise<void> {
    user.value = await api<SessionUser>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    await loadOrganization()
  }

  async function register(payload: Record<string, string>): Promise<void> {
    user.value = await api<SessionUser>('/api/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    await loadOrganization()
  }

  async function logout(): Promise<void> {
    await api('/api/logout', { method: 'POST' })
    user.value = null
    state.staff = []
    state.shifts = []
  }

  async function importCsv(text: string): Promise<{ ok: boolean; errors: string[] }> {
    try {
      const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/csv`, {
        method: 'POST',
        body: JSON.stringify({ csv: text }),
      })
      applySnapshot(snapshot)
      return { ok: true, errors: [] }
    } catch (err) {
      if (err instanceof ApiError) return { ok: false, errors: err.errors.length ? err.errors : [err.message] }
      return { ok: false, errors: ['Could not import the CSV.'] }
    }
  }

  function analyzeCallOut(shiftId: string, absentStaffId: string | null) {
    const ranking = rankReplacements(state.staff, state.shifts, shiftId, absentStaffId)
    const chains = ranking.eligible.length === 0 ? findSwapChains(state.staff, state.shifts, shiftId, absentStaffId) : []
    return { ranking, chains }
  }

  function parseMessage(message: string) {
    return parseCallOutMessage(message, teamStaff.value, teamShifts.value, state.weekStart)
  }

  async function assignCoverage(shiftId: string, staffId: string, absentStaffId: string | null): Promise<void> {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/coverage`, {
      method: 'POST',
      body: JSON.stringify({ shift_id: shiftId, staff_id: staffId, absent_staff_id: absentStaffId }),
    })
    applySnapshot(snapshot)
  }

  async function applyChain(chain: SwapChain): Promise<void> {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/swap-chains`, {
      method: 'POST',
      body: JSON.stringify({
        summary: chain.summary,
        steps: chain.steps.map((step) => ({
          staffId: step.staffId,
          fromShiftId: step.fromShiftId,
          toShiftId: step.toShiftId,
        })),
      }),
    })
    applySnapshot(snapshot)
  }

  async function reportCallOut(shiftId: string, staffMemberId: string | null, message: string): Promise<void> {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/call-outs`, {
      method: 'POST',
      body: JSON.stringify({ shift_id: shiftId, staff_member_id: staffMemberId, message: message.slice(0, 280) }),
    })
    applySnapshot(snapshot)
  }

  async function offerCover(callOutId: string, staffMemberId: string): Promise<void> {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/call-outs/${callOutId}/cover-offers`, {
      method: 'POST',
      body: JSON.stringify({ staff_member_id: staffMemberId }),
    })
    applySnapshot(snapshot)
  }

  async function decideCover(offerId: string, decision: 'accept' | 'decline'): Promise<void> {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/cover-offers/${offerId}/${decision}`, {
      method: 'POST',
    })
    applySnapshot(snapshot)
  }

  async function offerSwap(input: {
    fromStaffId: string
    fromShiftId: string
    toStaffId: string
    toShiftId: string | null
    note: string
  }): Promise<void> {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/swaps`, {
      method: 'POST',
      body: JSON.stringify({
        from_staff_id: input.fromStaffId,
        from_shift_id: input.fromShiftId,
        to_staff_id: input.toStaffId,
        to_shift_id: input.toShiftId,
        note: input.note.slice(0, 280),
      }),
    })
    applySnapshot(snapshot)
  }

  async function decideSwap(swapId: string, decision: 'accept' | 'decline' | 'approve' | 'reject'): Promise<void> {
    const snapshot = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/swaps/${swapId}/${decision}`, {
      method: 'POST',
    })
    applySnapshot(snapshot)
  }

  async function importLocalState(): Promise<void> {
    const snapshot = readLocalSnapshot()
    if (!snapshot) return
    const next = await api<OrgSnapshot>(`/api/organizations/${activeSlug.value}/import-local`, {
      method: 'POST',
      body: JSON.stringify({ state: snapshot }),
    })
    markLocalImported()
    applySnapshot(next)
  }

  return {
    user,
    loading,
    error,
    state,
    membership,
    orgName,
    activeSlug,
    pendingImport,
    callOuts,
    coverOffers,
    teamStaff,
    teamShifts,
    visibleShifts,
    teamSwaps,
    teamAudit,
    fairness,
    staffName,
    refreshUser,
    loadOrganization,
    login,
    register,
    logout,
    importCsv,
    analyzeCallOut,
    parseMessage,
    assignCoverage,
    applyChain,
    reportCallOut,
    offerCover,
    decideCover,
    offerSwap,
    decideSwap,
    importLocalState,
  }
}

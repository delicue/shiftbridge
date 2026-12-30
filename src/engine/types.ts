export type TeamId = 'clinic' | 'restaurant'

export type ClinicRole = 'RN' | 'MA' | 'Front Desk'
export type RestaurantRole = 'Cook' | 'Server' | 'Host'
export type Role = ClinicRole | RestaurantRole

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface AvailabilityWindow {
  day: Weekday
  start: string
  end: string
}

export interface StaffMember {
  id: string
  name: string
  role: Role
  teamId: TeamId
  maxHours: number
  minRestHours: number
  recentExtraShifts: number
  availability: AvailabilityWindow[]
}

export interface Shift {
  id: string
  teamId: TeamId
  date: string
  start: string
  end: string
  role: Role
  assignedStaffId: string | null
  originalStaffId: string | null
}

export type SwapStatus = 'pending' | 'approved' | 'declined'

export interface SwapOffer {
  id: string
  teamId: TeamId
  fromStaffId: string
  fromShiftId: string
  toStaffId: string
  toShiftId: string | null
  note: string
  status: SwapStatus
  createdAt: string
}

export interface AuditEntry {
  id: string
  teamId: TeamId
  timestamp: string
  actor: string
  action: string
  details: string
}

export interface AppState {
  version: 1
  activeTeamId: TeamId
  weekStart: string
  staff: StaffMember[]
  shifts: Shift[]
  swaps: SwapOffer[]
  audit: AuditEntry[]
}

export interface TimeRange {
  date: string
  start: string
  end: string
}

export interface ConstraintFailure {
  code:
    | 'absent'
    | 'role'
    | 'availability'
    | 'overlap'
    | 'rest'
    | 'max_hours'
    | 'already_assigned'
  reason: string
}

export interface ScoreBreakdown {
  roleMatch: number
  availability: number
  restBuffer: number
  hoursHeadroom: number
  overtimeRisk: number
  fairness: number
  total: number
}

export interface RankedCandidate {
  staff: StaffMember
  eligible: boolean
  score: number
  breakdown: ScoreBreakdown | null
  reasons: string[]
  disqualifyReasons: string[]
  projectedHours: number
  overtimeRisk: boolean
}

export interface RankingResult {
  shift: Shift
  absentStaffId: string | null
  eligible: RankedCandidate[]
  disqualified: RankedCandidate[]
}

export interface SwapChainStep {
  staffId: string
  staffName: string
  fromShiftId: string | null
  toShiftId: string
  explanation: string
}

export interface SwapChain {
  id: string
  length: 2 | 3
  steps: SwapChainStep[]
  summary: string
  score: number
}

export interface ParsedCallOut {
  ok: boolean
  staffId: string | null
  staffName: string | null
  date: string | null
  start: string | null
  end: string | null
  shiftId: string | null
  message: string
  errors: string[]
}

export interface CsvParseResult {
  ok: boolean
  shifts: Omit<Shift, 'id' | 'teamId' | 'originalStaffId'>[]
  errors: string[]
}

export const OVERTIME_HOURS = 40
export const CLINIC_ROLES: ClinicRole[] = ['RN', 'MA', 'Front Desk']
export const RESTAURANT_ROLES: RestaurantRole[] = ['Cook', 'Server', 'Host']
export const ALL_ROLES: Role[] = [...CLINIC_ROLES, ...RESTAURANT_ROLES]

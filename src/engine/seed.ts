import type { AppState, AvailabilityWindow, Role, Shift, StaffMember, TeamId, Weekday } from './types'

export const DEMO_WEEK_START = '2026-12-28'

function window(day: Weekday, start: string, end: string): AvailabilityWindow {
  return { day, start, end }
}

function allDays(start: string, end: string, days: Weekday[] = [0, 1, 2, 3, 4, 5, 6]): AvailabilityWindow[] {
  return days.map((day) => window(day, start, end))
}

function staff(
  partial: Omit<StaffMember, 'availability'> & { availability: AvailabilityWindow[] },
): StaffMember {
  return partial
}

export const CLINIC_STAFF: StaffMember[] = [
  staff({
    id: 'c-maria',
    name: 'Maria Santos',
    role: 'RN',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 10,
    recentExtraShifts: 1,
    availability: allDays('07:00', '23:00', [0, 1, 2, 3, 4]),
  }),
  staff({
    id: 'c-james',
    name: 'James Okonkwo',
    role: 'RN',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 10,
    recentExtraShifts: 3,
    availability: allDays('07:00', '23:00'),
  }),
  staff({
    id: 'c-priya',
    name: 'Priya Shah',
    role: 'RN',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 10,
    recentExtraShifts: 0,
    availability: [
      ...allDays('11:00', '23:00', [0, 1, 2, 3, 4]),
      ...allDays('07:00', '23:00', [5, 6]),
    ],
  }),
  staff({
    id: 'c-elena',
    name: 'Elena Vasquez',
    role: 'RN',
    teamId: 'clinic',
    maxHours: 36,
    minRestHours: 12,
    recentExtraShifts: 2,
    availability: allDays('07:00', '23:00', [0, 2, 3, 4, 5]),
  }),
  staff({
    id: 'c-luis',
    name: 'Luis Ortega',
    role: 'RN',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 10,
    recentExtraShifts: 0,
    availability: [
      ...allDays('07:00', '23:00', [0, 1, 2, 4, 5, 6]),
      window(3, '09:00', '19:00'),
    ],
  }),
  staff({
    id: 'c-chris',
    name: 'Chris Nguyen',
    role: 'MA',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 1,
    availability: allDays('07:00', '20:00', [0, 1, 2, 3, 4]),
  }),
  staff({
    id: 'c-aisha',
    name: 'Aisha Rahman',
    role: 'MA',
    teamId: 'clinic',
    maxHours: 36,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('07:00', '20:00', [0, 1, 2, 3, 4, 5]),
  }),
  staff({
    id: 'c-diego',
    name: 'Diego Morales',
    role: 'MA',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 2,
    availability: allDays('07:00', '20:00'),
  }),
  staff({
    id: 'c-hannah',
    name: 'Hannah Brooks',
    role: 'MA',
    teamId: 'clinic',
    maxHours: 32,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('07:00', '20:00', [1, 2, 3, 4, 5, 6]),
  }),
  staff({
    id: 'c-omar',
    name: 'Omar Haddad',
    role: 'Front Desk',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 1,
    availability: allDays('07:00', '19:00', [0, 1, 2, 3, 4]),
  }),
  staff({
    id: 'c-lily',
    name: 'Lily Chen',
    role: 'Front Desk',
    teamId: 'clinic',
    maxHours: 32,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('07:00', '19:00', [0, 1, 2, 3, 4, 5]),
  }),
  staff({
    id: 'c-noah',
    name: 'Noah Williams',
    role: 'Front Desk',
    teamId: 'clinic',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 2,
    availability: allDays('07:00', '19:00'),
  }),
]

export const RESTAURANT_STAFF: StaffMember[] = [
  staff({
    id: 'r-marco',
    name: 'Marco Ruiz',
    role: 'Cook',
    teamId: 'restaurant',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 2,
    availability: allDays('10:00', '23:00'),
  }),
  staff({
    id: 'r-nina',
    name: 'Nina Patel',
    role: 'Cook',
    teamId: 'restaurant',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('10:00', '22:00', [0, 1, 2, 3, 4, 5]),
  }),
  staff({
    id: 'r-ben',
    name: 'Ben Carter',
    role: 'Cook',
    teamId: 'restaurant',
    maxHours: 36,
    minRestHours: 8,
    recentExtraShifts: 1,
    availability: allDays('15:00', '23:00'),
  }),
  staff({
    id: 'r-keisha',
    name: 'Keisha Brown',
    role: 'Server',
    teamId: 'restaurant',
    maxHours: 32,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('10:00', '22:00', [1, 2, 3, 4, 5, 6]),
  }),
  staff({
    id: 'r-jonah',
    name: 'Jonah Lee',
    role: 'Server',
    teamId: 'restaurant',
    maxHours: 36,
    minRestHours: 8,
    recentExtraShifts: 3,
    availability: allDays('10:00', '23:00'),
  }),
  staff({
    id: 'r-amira',
    name: 'Amira Sol',
    role: 'Server',
    teamId: 'restaurant',
    maxHours: 32,
    minRestHours: 8,
    recentExtraShifts: 1,
    availability: allDays('16:00', '23:00'),
  }),
  staff({
    id: 'r-paul',
    name: 'Paul Nguyen',
    role: 'Server',
    teamId: 'restaurant',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('10:00', '22:00', [0, 1, 2, 3, 4]),
  }),
  staff({
    id: 'r-rita',
    name: 'Rita Gomez',
    role: 'Host',
    teamId: 'restaurant',
    maxHours: 32,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('10:00', '22:00', [0, 1, 2, 3, 4, 5]),
  }),
  staff({
    id: 'r-owen',
    name: 'Owen Clark',
    role: 'Host',
    teamId: 'restaurant',
    maxHours: 28,
    minRestHours: 8,
    recentExtraShifts: 1,
    availability: allDays('16:00', '23:00'),
  }),
  staff({
    id: 'r-sasha',
    name: 'Sasha Kim',
    role: 'Host',
    teamId: 'restaurant',
    maxHours: 32,
    minRestHours: 8,
    recentExtraShifts: 2,
    availability: allDays('10:00', '22:00'),
  }),
  staff({
    id: 'r-luis',
    name: 'Luis Romero',
    role: 'Cook',
    teamId: 'restaurant',
    maxHours: 40,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('10:00', '18:00', [0, 1, 2, 3, 4]),
  }),
  staff({
    id: 'r-ivy',
    name: 'Ivy Chen',
    role: 'Server',
    teamId: 'restaurant',
    maxHours: 30,
    minRestHours: 8,
    recentExtraShifts: 0,
    availability: allDays('10:00', '16:00', [0, 2, 4, 5, 6]),
  }),
]

function shift(
  id: string,
  teamId: TeamId,
  date: string,
  start: string,
  end: string,
  role: Role,
  assignedStaffId: string,
): Shift {
  return {
    id,
    teamId,
    date,
    start,
    end,
    role,
    assignedStaffId,
    originalStaffId: assignedStaffId,
  }
}

export const CLINIC_SHIFTS: Shift[] = [
  shift('c-mon-rn-am', 'clinic', '2026-12-28', '07:00', '15:00', 'RN', 'c-maria'),
  shift('c-mon-rn-pm', 'clinic', '2026-12-28', '15:00', '23:00', 'RN', 'c-luis'),
  shift('c-mon-ma-am', 'clinic', '2026-12-28', '07:00', '15:00', 'MA', 'c-chris'),
  shift('c-mon-ma-pm', 'clinic', '2026-12-28', '12:00', '20:00', 'MA', 'c-aisha'),
  shift('c-mon-fd-am', 'clinic', '2026-12-28', '07:00', '15:00', 'Front Desk', 'c-omar'),
  shift('c-mon-fd-pm', 'clinic', '2026-12-28', '11:00', '19:00', 'Front Desk', 'c-lily'),

  shift('c-tue-rn-am', 'clinic', '2026-12-29', '07:00', '15:00', 'RN', 'c-maria'),
  shift('c-tue-rn-pm', 'clinic', '2026-12-29', '15:00', '23:00', 'RN', 'c-james'),
  shift('c-tue-ma-am', 'clinic', '2026-12-29', '07:00', '15:00', 'MA', 'c-diego'),
  shift('c-tue-ma-pm', 'clinic', '2026-12-29', '12:00', '20:00', 'MA', 'c-hannah'),
  shift('c-tue-fd-am', 'clinic', '2026-12-29', '07:00', '15:00', 'Front Desk', 'c-noah'),
  shift('c-tue-fd-pm', 'clinic', '2026-12-29', '11:00', '19:00', 'Front Desk', 'c-lily'),

  shift('c-wed-rn-am', 'clinic', '2026-12-30', '07:00', '15:00', 'RN', 'c-elena'),
  shift('c-wed-rn-pm', 'clinic', '2026-12-30', '15:00', '23:00', 'RN', 'c-luis'),
  shift('c-wed-ma-am', 'clinic', '2026-12-30', '07:00', '15:00', 'MA', 'c-chris'),
  shift('c-wed-ma-pm', 'clinic', '2026-12-30', '12:00', '20:00', 'MA', 'c-aisha'),
  shift('c-wed-fd-am', 'clinic', '2026-12-30', '07:00', '15:00', 'Front Desk', 'c-omar'),
  shift('c-wed-fd-pm', 'clinic', '2026-12-30', '11:00', '19:00', 'Front Desk', 'c-lily'),

  shift('c-thu-rn-am', 'clinic', '2026-12-31', '07:00', '15:00', 'RN', 'c-elena'),
  shift('c-thu-rn-am2', 'clinic', '2026-12-31', '07:00', '15:00', 'RN', 'c-maria'),
  shift('c-thu-rn-mid', 'clinic', '2026-12-31', '11:00', '19:00', 'RN', 'c-priya'),
  shift('c-thu-rn-pm', 'clinic', '2026-12-31', '15:00', '23:00', 'RN', 'c-james'),
  shift('c-thu-ma-am', 'clinic', '2026-12-31', '07:00', '15:00', 'MA', 'c-diego'),
  shift('c-thu-ma-pm', 'clinic', '2026-12-31', '12:00', '20:00', 'MA', 'c-hannah'),
  shift('c-thu-fd-am', 'clinic', '2026-12-31', '07:00', '15:00', 'Front Desk', 'c-noah'),
  shift('c-thu-fd-pm', 'clinic', '2026-12-31', '11:00', '19:00', 'Front Desk', 'c-omar'),

  shift('c-fri-rn-am', 'clinic', '2027-01-01', '07:00', '15:00', 'RN', 'c-maria'),
  shift('c-fri-rn-pm', 'clinic', '2027-01-01', '15:00', '23:00', 'RN', 'c-priya'),
  shift('c-fri-ma-am', 'clinic', '2027-01-01', '07:00', '15:00', 'MA', 'c-chris'),
  shift('c-fri-ma-pm', 'clinic', '2027-01-01', '12:00', '20:00', 'MA', 'c-aisha'),
  shift('c-fri-fd-am', 'clinic', '2027-01-01', '07:00', '15:00', 'Front Desk', 'c-lily'),
  shift('c-fri-fd-pm', 'clinic', '2027-01-01', '11:00', '19:00', 'Front Desk', 'c-noah'),

  shift('c-sat-rn-am', 'clinic', '2027-01-02', '07:00', '15:00', 'RN', 'c-james'),
  shift('c-sat-rn-pm', 'clinic', '2027-01-02', '15:00', '23:00', 'RN', 'c-priya'),
  shift('c-sat-ma-am', 'clinic', '2027-01-02', '07:00', '15:00', 'MA', 'c-diego'),
  shift('c-sat-fd-am', 'clinic', '2027-01-02', '07:00', '15:00', 'Front Desk', 'c-noah'),

  shift('c-sun-rn-am', 'clinic', '2027-01-03', '07:00', '15:00', 'RN', 'c-luis'),
  shift('c-sun-rn-pm', 'clinic', '2027-01-03', '15:00', '23:00', 'RN', 'c-elena'),
  shift('c-sun-ma-am', 'clinic', '2027-01-03', '07:00', '15:00', 'MA', 'c-hannah'),
  shift('c-sun-fd-am', 'clinic', '2027-01-03', '07:00', '15:00', 'Front Desk', 'c-noah'),
]

export const RESTAURANT_SHIFTS: Shift[] = [
  shift('r-mon-cook-am', 'restaurant', '2026-12-28', '10:00', '16:00', 'Cook', 'r-nina'),
  shift('r-mon-cook-pm', 'restaurant', '2026-12-28', '16:00', '23:00', 'Cook', 'r-marco'),
  shift('r-mon-srv-am', 'restaurant', '2026-12-28', '10:00', '16:00', 'Server', 'r-paul'),
  shift('r-mon-srv-pm', 'restaurant', '2026-12-28', '16:00', '23:00', 'Server', 'r-jonah'),
  shift('r-mon-host', 'restaurant', '2026-12-28', '16:00', '22:00', 'Host', 'r-rita'),

  shift('r-tue-cook-am', 'restaurant', '2026-12-29', '10:00', '16:00', 'Cook', 'r-luis'),
  shift('r-tue-cook-pm', 'restaurant', '2026-12-29', '16:00', '23:00', 'Cook', 'r-ben'),
  shift('r-tue-srv-am', 'restaurant', '2026-12-29', '10:00', '16:00', 'Server', 'r-keisha'),
  shift('r-tue-srv-pm', 'restaurant', '2026-12-29', '16:00', '23:00', 'Server', 'r-amira'),
  shift('r-tue-host', 'restaurant', '2026-12-29', '10:00', '16:00', 'Host', 'r-sasha'),

  shift('r-wed-cook-am', 'restaurant', '2026-12-30', '10:00', '16:00', 'Cook', 'r-nina'),
  shift('r-wed-cook-pm', 'restaurant', '2026-12-30', '16:00', '23:00', 'Cook', 'r-marco'),
  shift('r-wed-srv-am', 'restaurant', '2026-12-30', '10:00', '16:00', 'Server', 'r-ivy'),
  shift('r-wed-srv-pm', 'restaurant', '2026-12-30', '16:00', '23:00', 'Server', 'r-jonah'),
  shift('r-wed-host', 'restaurant', '2026-12-30', '16:00', '22:00', 'Host', 'r-owen'),

  shift('r-thu-cook-am', 'restaurant', '2026-12-31', '10:00', '16:00', 'Cook', 'r-luis'),
  shift('r-thu-cook-pm', 'restaurant', '2026-12-31', '16:00', '23:00', 'Cook', 'r-ben'),
  shift('r-thu-srv-am', 'restaurant', '2026-12-31', '10:00', '16:00', 'Server', 'r-keisha'),
  shift('r-thu-srv-pm', 'restaurant', '2026-12-31', '16:00', '23:00', 'Server', 'r-amira'),
  shift('r-thu-host', 'restaurant', '2026-12-31', '16:00', '22:00', 'Host', 'r-sasha'),
]

function restaurantFridayFix(): Shift[] {
  return [
    shift('r-fri-cook-am', 'restaurant', '2027-01-01', '10:00', '16:00', 'Cook', 'r-nina'),
    shift('r-fri-cook-pm', 'restaurant', '2027-01-01', '16:00', '23:00', 'Cook', 'r-marco'),
    shift('r-fri-srv-am', 'restaurant', '2027-01-01', '10:00', '16:00', 'Server', 'r-paul'),
    shift('r-fri-srv-pm', 'restaurant', '2027-01-01', '16:00', '23:00', 'Server', 'r-jonah'),
    shift('r-fri-host', 'restaurant', '2027-01-01', '10:00', '16:00', 'Host', 'r-rita'),
    shift('r-sat-cook-am', 'restaurant', '2027-01-02', '10:00', '16:00', 'Cook', 'r-nina'),
    shift('r-sat-cook-pm', 'restaurant', '2027-01-02', '16:00', '23:00', 'Cook', 'r-marco'),
    shift('r-sat-srv-am', 'restaurant', '2027-01-02', '10:00', '16:00', 'Server', 'r-ivy'),
    shift('r-sat-srv-pm', 'restaurant', '2027-01-02', '16:00', '23:00', 'Server', 'r-keisha'),
    shift('r-sat-host', 'restaurant', '2027-01-02', '16:00', '22:00', 'Host', 'r-owen'),
    shift('r-sun-cook-am', 'restaurant', '2027-01-03', '10:00', '16:00', 'Cook', 'r-nina'),
    shift('r-sun-cook-pm', 'restaurant', '2027-01-03', '16:00', '23:00', 'Cook', 'r-ben'),
    shift('r-sun-srv-am', 'restaurant', '2027-01-03', '10:00', '16:00', 'Server', 'r-ivy'),
    shift('r-sun-srv-pm', 'restaurant', '2027-01-03', '16:00', '23:00', 'Server', 'r-jonah'),
    shift('r-sun-host', 'restaurant', '2027-01-03', '10:00', '16:00', 'Host', 'r-sasha'),
  ]
}

export function createSeedState(): AppState {
  const restaurantShifts = [...RESTAURANT_SHIFTS, ...restaurantFridayFix()]

  return {
    version: 1,
    activeTeamId: 'clinic',
    weekStart: DEMO_WEEK_START,
    staff: [...CLINIC_STAFF, ...RESTAURANT_STAFF].map((person) => ({
      ...person,
      availability: person.availability.map((slot) => ({ ...slot })),
    })),
    shifts: [...CLINIC_SHIFTS, ...restaurantShifts].map((item) => ({ ...item })),
    swaps: [
      {
        id: 'swap-demo-1',
        teamId: 'clinic',
        fromStaffId: 'c-chris',
        fromShiftId: 'c-wed-ma-am',
        toStaffId: 'c-aisha',
        toShiftId: 'c-wed-ma-pm',
        note: 'Chris has a morning appointment and can take the afternoon MA shift.',
        status: 'pending',
        createdAt: '2026-12-27T15:04:00.000Z',
      },
    ],
    audit: [
      {
        id: 'audit-seed',
        teamId: 'clinic',
        timestamp: '2026-12-27T12:00:00.000Z',
        actor: 'System',
        action: 'seed',
        details: 'Loaded the Harbor Street Clinic demo week of 28 Dec 2026.',
      },
    ],
  }
}

export function cloneState(state: AppState): AppState {
  return JSON.parse(JSON.stringify(state)) as AppState
}

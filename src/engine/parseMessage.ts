import { addDays, formatDayName, parseTimeToMinutes, weekdayOf } from './time'
import { MAX_MESSAGE_CHARS } from './limits'
import type { ParsedCallOut, Shift, StaffMember } from './types'

const WEEKDAYS: Record<string, number> = {
  monday: 0,
  mon: 0,
  tuesday: 1,
  tue: 1,
  tues: 1,
  wednesday: 2,
  wed: 2,
  thursday: 3,
  thu: 3,
  thur: 3,
  thurs: 3,
  friday: 4,
  fri: 4,
  saturday: 5,
  sat: 5,
  sunday: 6,
  sun: 6,
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()
}

function parseClock(raw: string, fallbackMeridiem?: 'am' | 'pm'): string | null {
  const match = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/)
  if (!match) return null
  let hours = Number(match[1])
  const minutes = Number(match[2] ?? '0')
  const meridiem = (match[3] as 'am' | 'pm' | undefined) ?? fallbackMeridiem
  if (minutes > 59) return null
  if (meridiem) {
    if (hours < 1 || hours > 12) return null
    if (meridiem === 'am') hours = hours === 12 ? 0 : hours
    if (meridiem === 'pm') hours = hours === 12 ? 12 : hours + 12
  } else if (hours <= 6) {
    hours += 12
  }
  if (hours > 23) return null
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

function extractTimeRange(text: string): { start: string; end: string } | null {
  const match = text.match(
    /(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:-|–|to)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/,
  )
  if (!match) return null
  const endRaw = match[2]
  const startRaw = match[1]
  const endMeridiem = endRaw.match(/(am|pm)/)?.[1] as 'am' | 'pm' | undefined
  const startMeridiem = startRaw.match(/(am|pm)/)?.[1] as 'am' | 'pm' | undefined
  const start = parseClock(startRaw, startMeridiem ?? (endMeridiem === 'pm' && !startMeridiem ? 'am' : undefined))
  const end = parseClock(endRaw, endMeridiem ?? (startMeridiem === 'am' && !endMeridiem ? 'pm' : undefined))
  if (!start || !end) return null
  if (parseTimeToMinutes(start) === null || parseTimeToMinutes(end) === null) return null
  return { start, end }
}

function findStaff(text: string, staff: StaffMember[]): StaffMember | null {
  const ranked = staff
    .slice()
    .sort((a, b) => b.name.length - a.name.length || a.id.localeCompare(b.id))
  for (const person of ranked) {
    if (text.includes(person.name.toLowerCase())) return person
  }
  for (const person of ranked) {
    const first = person.name.split(' ')[0]?.toLowerCase()
    if (first && new RegExp(`\\b${first}\\b`).test(text)) return person
  }
  return null
}

function resolveDate(text: string, weekStart: string): string | null {
  const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/)
  if (iso) return iso[1]
  for (const [label, weekday] of Object.entries(WEEKDAYS)) {
    if (new RegExp(`\\b${label}\\b`).test(text)) {
      return addDays(weekStart, weekday)
    }
  }
  return null
}

export function parseCallOutMessage(
  message: string,
  staff: StaffMember[],
  shifts: Shift[],
  weekStart: string,
): ParsedCallOut {
  const errors: string[] = []
  if (message.length > MAX_MESSAGE_CHARS) {
    return {
      ok: false,
      staffId: null,
      staffName: null,
      date: null,
      start: null,
      end: null,
      shiftId: null,
      message,
      errors: [`Call-out message is too long. Keep it under ${MAX_MESSAGE_CHARS} characters.`],
    }
  }

  const text = normalize(message)
  if (!text) {
    return {
      ok: false,
      staffId: null,
      staffName: null,
      date: null,
      start: null,
      end: null,
      shiftId: null,
      message,
      errors: ['Type a call-out message, for example "Maria can\'t make Tuesday 7-3".'],
    }
  }

  const person = findStaff(text, staff)
  if (!person) errors.push('Could not match a staff name in that message.')

  const date = resolveDate(text, weekStart)
  if (!date) errors.push('Could not find a weekday or date in that message.')

  const range = extractTimeRange(text)
  const teamShifts = shifts.filter((shift) => !person || shift.assignedStaffId === person.id)

  let matched: Shift | undefined
  if (person && date) {
    const dayShifts = teamShifts.filter((shift) => shift.date === date && shift.assignedStaffId === person.id)
    if (range) {
      matched = dayShifts.find((shift) => shift.start === range.start && shift.end === range.end)
      if (!matched) {
        matched = dayShifts.find((shift) => {
          const startDelta = Math.abs((parseTimeToMinutes(shift.start) ?? 0) - (parseTimeToMinutes(range.start) ?? 0))
          const endDelta = Math.abs((parseTimeToMinutes(shift.end) ?? 0) - (parseTimeToMinutes(range.end) ?? 0))
          return startDelta <= 60 && endDelta <= 60
        })
      }
      if (!matched) {
        errors.push(
          `${person.name} has no shift on ${formatDayName(date)} ${range.start}–${range.end}.`,
        )
      }
    } else if (dayShifts.length === 1) {
      matched = dayShifts[0]
    } else if (dayShifts.length === 0) {
      errors.push(`${person.name} has no assigned shift on ${formatDayName(date)}.`)
    } else {
      errors.push(
        `${person.name} has ${dayShifts.length} shifts on ${formatDayName(date)}. Include a time range such as 7-3.`,
      )
    }
  }

  return {
    ok: errors.length === 0 && Boolean(matched),
    staffId: person?.id ?? null,
    staffName: person?.name ?? null,
    date: date ?? matched?.date ?? null,
    start: range?.start ?? matched?.start ?? null,
    end: range?.end ?? matched?.end ?? null,
    shiftId: matched?.id ?? null,
    message,
    errors,
  }
}

export function weekdayLabel(date: string): string {
  return formatDayName(date)
}

export function weekdayIndex(date: string): number {
  return weekdayOf(date)
}

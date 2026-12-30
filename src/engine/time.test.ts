import { describe, expect, it } from 'vitest'
import {
  addDays,
  durationHours,
  formatDayName,
  mondayOf,
  parseTimeToMinutes,
  rangesOverlap,
  restHoursBetween,
  weekdayOf,
  weekDates,
} from './time'

describe('time helpers', () => {
  it('parses valid clock times and rejects invalid ones', () => {
    expect(parseTimeToMinutes('07:00')).toBe(7 * 60)
    expect(parseTimeToMinutes('23:30')).toBe(23 * 60 + 30)
    expect(parseTimeToMinutes('24:00')).toBeNull()
    expect(parseTimeToMinutes('7:00')).toBe(7 * 60)
    expect(parseTimeToMinutes('noon')).toBeNull()
  })

  it('treats Monday as weekday 0 and finds the demo week', () => {
    expect(weekdayOf('2026-12-28')).toBe(0)
    expect(weekdayOf('2026-12-29')).toBe(1)
    expect(formatDayName('2026-12-29')).toBe('Tuesday')
    expect(mondayOf('2026-12-31')).toBe('2026-12-28')
    expect(weekDates('2026-12-28')).toHaveLength(7)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('computes duration, overlap, and rest across midnight', () => {
    const morning = { date: '2026-12-29', start: '07:00', end: '15:00' }
    const evening = { date: '2026-12-29', start: '15:00', end: '23:00' }
    const overnight = { date: '2026-12-29', start: '22:00', end: '06:00' }
    expect(durationHours(morning)).toBe(8)
    expect(durationHours(overnight)).toBe(8)
    expect(rangesOverlap(morning, evening)).toBe(false)
    expect(rangesOverlap(morning, { date: '2026-12-29', start: '14:00', end: '18:00' })).toBe(true)
    expect(restHoursBetween(morning, evening)).toBe(0)
    expect(restHoursBetween(evening, { date: '2026-12-30', start: '07:00', end: '15:00' })).toBe(8)
  })
})

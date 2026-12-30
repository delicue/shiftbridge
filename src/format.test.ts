import { describe, expect, it } from 'vitest'
import { formatLocalDateTime } from './format'

describe('audit timestamp formatting', () => {
  it('renders a readable local date and time', () => {
    const formatted = formatLocalDateTime('2026-12-30T13:22:24.000Z')
    expect(formatted).not.toMatch(/T\d{2}:/)
    expect(formatted).toMatch(/^[A-Z][a-z]{2} \d{1,2}, \d{1,2}:\d{2}\s?(AM|PM)$/)
  })

  it('returns the original value when the timestamp is invalid', () => {
    expect(formatLocalDateTime('not-a-date')).toBe('not-a-date')
  })
})

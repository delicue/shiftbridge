export const MAX_CSV_CHARS = 200_000
export const MAX_CSV_ROWS = 400
export const MAX_CSV_CELL = 120
export const MAX_MESSAGE_CHARS = 280
export const MAX_NOTE_CHARS = 280
export const MAX_FILE_BYTES = 200_000
export const MAX_STAFF = 80
export const MAX_SHIFTS = 500
export const MAX_SWAPS = 200
export const MAX_AUDIT = 300
export const MAX_STORAGE_CHARS = 500_000

export function clip(value: string, max = MAX_CSV_CELL): string {
  return value.length > max ? `${value.slice(0, max)}…` : value
}

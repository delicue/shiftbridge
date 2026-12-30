const FORMULA_PREFIX = /^[=+\-@\t\r]/

export function escapeCsvCell(value: string): string {
  let cell = value.replace(/\r\n/g, '\n')
  if (FORMULA_PREFIX.test(cell)) {
    cell = `'${cell}`
  }
  if (/[",\n\r]/.test(cell)) {
    return `"${cell.replace(/"/g, '""')}"`
  }
  return cell
}

export function csvRow(cells: string[]): string {
  return cells.map(escapeCsvCell).join(',')
}

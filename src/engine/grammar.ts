const ABBREVIATION_AN_LETTERS = new Set(['A', 'E', 'F', 'H', 'I', 'L', 'M', 'N', 'O', 'R', 'S', 'X'])

export function isRoleAbbreviation(role: string): boolean {
  return /^[A-Z]{2,}$/.test(role.trim())
}

export function articleForRole(role: string): 'a' | 'an' {
  const trimmed = role.trim()
  if (!trimmed) return 'a'
  if (isRoleAbbreviation(trimmed)) {
    return ABBREVIATION_AN_LETTERS.has(trimmed[0]!.toUpperCase()) ? 'an' : 'a'
  }
  return /^[aeiou]/i.test(trimmed) ? 'an' : 'a'
}

export function withRoleArticle(role: string): string {
  return `${articleForRole(role)} ${role}`
}

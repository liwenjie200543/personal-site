export const projectsPerPage = 12
export type ProjectQuery = { category?: string | string[]; page?: string | string[] }

export function parseProjectQuery({ category, page: value }: ProjectQuery) {
  if (Array.isArray(category) || Array.isArray(value)) return null
  const page = Number(value ?? 1)
  return Number.isSafeInteger(page) && page >= 1 ? { category, page } : null
}

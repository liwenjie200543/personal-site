// Estimate only visible content, without traversing populated CMS relationships.
export function readingMinutes(document: unknown): number {
  const parts: string[] = []
  const visit = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    const node = value as Record<string, unknown>
    if (typeof node.text === 'string') parts.push(node.text)
    if (node.type === 'block' && node.fields && typeof node.fields === 'object') {
      const code = (node.fields as Record<string, unknown>).code
      if (typeof code === 'string') parts.push(code)
    }
    if (Array.isArray(node.children)) node.children.forEach(visit)
    if (node.root) visit(node.root)
  }
  visit(document)
  const text = parts.join(' ')
  const chinese = (text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length
  const words = (text.replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu, ' ').match(/[\p{L}\p{N}]+/gu) || []).length
  return Math.max(1, Math.ceil(chinese / 350 + words / 220))
}

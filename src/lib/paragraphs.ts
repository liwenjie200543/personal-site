import type { Post } from '../payload-types'

export function paragraphs(...lines: string[]): Post['body'] {
  return { root: { type: 'root', version: 1, format: '', indent: 0, direction: 'ltr',
    children: lines.map(text => ({ type: 'paragraph', version: 1, format: '', indent: 0,
      direction: 'ltr', children: [{ type: 'text', version: 1, mode: 'normal', style: '', detail: 0, format: 0, text }] })),
  } }
}

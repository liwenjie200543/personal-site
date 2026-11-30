import type { Post } from '../payload-types'
import type { Translate } from './site-language'

type Body = NonNullable<Post['body']>
type Node = Body['root']['children'][number]

export function localizeRichText(body: Body, t: Translate, href: (url: string) => string): Body {
  function visit(node: Node): Node {
    if (node.type === 'text' && typeof node.text === 'string') return { ...node, text: t(node.text) }
    const localized = { ...node }
    if (Array.isArray(node.children)) localized.children = node.children.map(visit)
    if (node.type === 'link' && node.fields && typeof node.fields === 'object' &&
      'url' in node.fields && typeof node.fields.url === 'string') {
      localized.fields = { ...node.fields, url: href(node.fields.url) }
    }
    return localized
  }
  return { ...body, root: { ...body.root, children: body.root.children.map(visit) } }
}

export interface OutlineHeading { id: string; label: string; level: number }
interface Node { type?: string; tag?: string; text?: string; children?: Node[] }

function nodeText(node: Node): string {
  if (typeof node.text === 'string') return node.text
  return (node.children ?? []).map(nodeText).join('')
}

export function articleOutline(children: Node[]) {
  const headings: OutlineHeading[] = []
  const ids = new WeakMap<Node, string>()
  const visit = (node: Node) => {
    if (node.type === 'heading' && /^h[1-6]$/.test(node.tag ?? '')) {
      const label = nodeText(node).trim()
      if (label) {
        const id = 'section-' + (headings.length + 1)
        ids.set(node, id)
        headings.push({id, label, level:Number(node.tag?.slice(1))})
      }
    }
    node.children?.forEach(visit)
  }
  children.forEach(visit)
  return {headings, ids}
}

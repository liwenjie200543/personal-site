import { paragraphs } from '../src/lib/paragraphs'

export const paragraph = (text: string) => paragraphs(text).root.children[0]
export const heading = (text: string) => ({ ...paragraph(text), type: 'heading', tag: 'h2' })

export function row(texts: string[], header = false) {
  return {
    type: 'tablerow',
    version: 1,
    children: texts.map((text) => ({
      type: 'tablecell',
      version: 1,
      headerState: header ? 1 : 0,
      colSpan: 1,
      rowSpan: 1,
      children: [paragraph(text)],
    })),
  }
}

export function sourceLink(label: string, url: string) {
  const line = paragraph(label)
  return {
    ...line,
    children: [
      {
        type: 'link',
        version: 3,
        fields: { linkType: 'custom', url, newTab: false },
        direction: 'ltr',
        format: '',
        indent: 0,
        children: line.children,
      },
    ],
  }
}

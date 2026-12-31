import { CodeBlock } from '@payloadcms/richtext-lexical'
import { names } from './content-fields'

export function codeBlockWithDiagrams() {
  // Read the public block configuration, so future Payload languages remain available.
  const language = CodeBlock().fields.find(field => 'name' in field && field.name === 'language')
  const languages: Record<string, string> = {}
  if (language?.type === 'select') {
    for (const option of language.options) {
      if (typeof option === 'string') languages[option] = option
      else languages[String(option.value)] = typeof option.label === 'string' ? option.label : String(option.value)
    }
  }
  return CodeBlock({
    languages: { ...languages, mermaid: 'Mermaid' },
    fieldOverrides: { labels: names('代码块', 'Code block', 'Code blocks') },
  })
}

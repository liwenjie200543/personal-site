import hljs from 'highlight.js'

const aliases: Record<string,string> = {html:'xml',shell:'bash',mysql:'sql',mdx:'markdown',bat:'dos'}
export function highlightCode(code:string, language:string) {
  const grammar = Object.hasOwn(aliases,language) ? aliases[language] : language
  if (!grammar || grammar === 'plaintext' || !hljs.getLanguage(grammar)) return null
  return hljs.highlight(code,{language:grammar,ignoreIllegals:true}).value
}

import assert from 'node:assert/strict'
import {test} from 'node:test'
import { articleOutline } from '../../src/lib/blog-outline'
import { highlightCode } from '../../src/lib/blog-highlight'
import { archivePage } from '../../src/lib/blog-queries'

test('repeated and nested headings keep distinct anchors and preserve formatted labels',()=>{
  const first={type:'heading',tag:'h2',children:[{text:'技术'},{text:'实践'}]}
  const second={type:'heading',tag:'h3',children:[{text:'技术实践'}]}
  const outline=articleOutline([first,{type:'quote',children:[second]}])
  assert.deepEqual(outline.headings,[
    {id:'section-1',label:'技术实践',level:2},{id:'section-2',label:'技术实践',level:3},
  ])
  assert.equal(outline.ids.get(second),'section-2')
})

test('code is tokenized server-side and unknown languages use escaped React text',()=>{
  const html=highlightCode('const s = "<example>";','javascript')
  assert.match(html!,/hljs-keyword/)
  assert.match(html!,/&lt;example&gt;/)
  assert.equal(highlightCode('example','unlisted-language'),null)
})

test('archive pagination accepts only positive safe integer page numbers',()=>{
  assert.equal(archivePage(undefined),1)
  assert.equal(archivePage('12'),12)
  for(const value of ['0','-1','1.1','12abc','9'.repeat(24),['2','3']]) assert.equal(archivePage(value),null)
})

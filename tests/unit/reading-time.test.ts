import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readingMinutes } from '../../src/lib/reading-time'

test('reading estimate counts CJK, Latin words and code without counting relationship payloads', () => {
  assert.equal(readingMinutes(null), 1)
  const root = { root:{ children:[{text:'字'.repeat(700)}, {children:[{text:'word '.repeat(220)}]},
    {type:'upload', value:{body:{text:'do not count '.repeat(1000)}}}] } }
  assert.equal(readingMinutes(root), 3)
  assert.equal(readingMinutes({root:{children:[{type:'block', fields:{code:'const '.repeat(441)}}]}}), 3)
})

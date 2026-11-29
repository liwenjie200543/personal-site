import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectPages, feedResponse, renderFeed } from '../../src/lib/discovery'

test('RSS escapes hostile markup and encodes unicode slugs', () => {
  const xml = renderFeed('https://example.test','A&B','<notes>',[{title:'<article>',slug:'测试',summary:'a & b',date:'2026-11-01T00:00:00Z'}])
  assert.match(xml,/A&amp;B/)
  assert.match(xml,/&lt;article&gt;/)
  assert.ok(xml.includes('/blog/'+encodeURIComponent('测试')))
  assert.ok(!xml.includes('<article>'))
})
test('clients can revalidate unchanged feeds and receive a new version after publication', () => {
  const first = feedResponse('before',null)
  const tag = first.headers.get('ETag')
  assert.equal(feedResponse('before','W/'+tag).status,304)
  assert.equal(feedResponse('after',tag).status,200)
  assert.notEqual(feedResponse('after',tag).headers.get('ETag'),tag)
})
test('sitemap collection consumes all pages, including a partial final page', async () => {
  const pages = [{docs:[1,2],nextPage:2},{docs:[3],nextPage:null}]
  assert.deepEqual(await collectPages(page=>Promise.resolve(pages[page-1])),[1,2,3])
})

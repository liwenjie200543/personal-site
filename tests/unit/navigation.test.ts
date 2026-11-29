import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentNavigationIndex } from '../../src/lib/navigation'
import { themePreference } from '../../src/lib/theme'

test('only the closest matching local navigation item is marked current',()=>{
  const origin='https://example.test'
  const links=['/','/blog','/blog/category','/blogroll','https://other.test/blog','/blog?page=2','https://example.test/about/'].map(url=>({url}))
  assert.equal(currentNavigationIndex(links,'/blog/category/practice',origin),2)
  assert.equal(currentNavigationIndex(links,'/blog/article',origin),1)
  assert.equal(currentNavigationIndex(links,'/blogroll',origin),3)
  assert.equal(currentNavigationIndex(links,'/about',origin),6)
  assert.equal(currentNavigationIndex(links,'/other',origin),-1)
  assert.equal(currentNavigationIndex(links,'/',origin),0)
})
test('only explicit valid preferences override the system appearance',()=>{
  assert.equal(themePreference('dark'),'dark')
  assert.equal(themePreference('light'),'light')
  assert.equal(themePreference('unknown'),null)
  assert.equal(themePreference(null),null)
})

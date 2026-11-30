import assert from 'node:assert/strict'
import { test } from 'node:test'
import { languageHref } from '../../src/lib/language'

test('language links keep filters, pagination and article fragments on the same public page', () => {
  for (const [zh, en] of [
    ['/', '/en'], ['/?page=2', '/en?page=2'], ['/blog?page=2', '/en/blog?page=2'],
    ['/projects?category=practice', '/en/projects?category=practice'],
    ['/blog/demo#section-2', '/en/blog/demo#section-2'],
  ]) {
    assert.equal(languageHref(zh, 'en'), en)
    assert.equal(languageHref(en, 'zh-CN'), zh)
    assert.equal(languageHref(en, 'en'), en)
  }
  for (const path of ['#section-2', '/rss.xml', '/api/media/file/cover.webp', '/admin', '/preview/posts/1', 'https://github.com/', '//other.example']) {
    assert.equal(languageHref(path, 'en'), path)
  }
})

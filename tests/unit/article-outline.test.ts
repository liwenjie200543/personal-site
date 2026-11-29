import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ArticleOutline } from '../../src/components/blog/ArticleOutline'

function renderOutline(count: number) {
  const headings = Array.from({ length: count }, (_, index) => ({
    id: 'section-' + (index + 1), label: 'Heading ' + (index + 1), level: 2,
  }))
  return renderToStaticMarkup(createElement(ArticleOutline, { headings }))
}

test('empty and short articles keep the table of contents compact', () => {
  assert.equal(renderOutline(0), '')
  const markup = renderOutline(5)
  assert.doesNotMatch(markup, /<details/)
  assert.equal((markup.match(/<a href=/g) ?? []).length, 5)
})

test('long mobile outlines start closed and retain every desktop anchor', () => {
  const markup = renderOutline(24)
  assert.match(markup, /<details class="outline-mobile">/)
  for (let index = 1; index <= 24; index++) {
    assert.equal(markup.split('href="#section-' + index + '"').length - 1, 2)
  }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { articleModel, imageModel, postCardModel, projectCardModel } from '../../src/lib/content-adapter'
import type { Media, Post, Project } from '../../src/payload-types'

test('image adapter only exposes public local media and strips CMS metadata', () => {
  const media = { id: 1, url: 'https://site.test/api/media/file/a.webp', alt: '封面', width: 600, height: 400, filename: 'a.webp' } as Media
  assert.deepEqual(imageModel(media, 'https://site.test'), { id: 1, url: '/api/media/file/a.webp', alt: '封面', width: 600, height: 400 })
  for (const value of [1, null, { ...media, url: 'https://elsewhere.test/api/media/file/a.webp' }, { ...media, url: '/admin' }]) {
    assert.equal(imageModel(value, 'https://site.test'), null)
  }
})
test('cards normalize unresolved relationships and repeated technologies', () => {
  const project = projectCardModel({ id: 1, title: 'Real', slug: 'real', summary: 'description', category: 7, cover: 8, stack: ['TS', 'TS'], status: 'active' } as Project)
  assert.equal(project.category, null)
  assert.equal(project.cover, null)
  assert.deepEqual(project.stack, ['TS'])
  const post = postCardModel({ id: 1, tags: [1, { id: 2, name: 'Agent', slug: 'agent' }], category: 1 } as Post)
  assert.deepEqual(post.tags, [{ id: 2, name: 'Agent', slug: 'agent' }])
})
test('article view omits self, draft and unresolved related posts', () => {
  const article = articleModel({ id: 1, _status: 'published', relatedPosts: [1,
    { id: 1, _status: 'published' }, { id: 2, _status: 'draft' },
    { id: 3, title: 'Published', slug: 'public', _status: 'published' }],
  } as Post)
  assert.deepEqual(article.relatedPosts, [{ id: 3, title: 'Published', slug: 'public' }])
  assert.equal(article.status, 'published')
})

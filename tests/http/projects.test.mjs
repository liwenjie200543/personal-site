import assert from 'node:assert/strict'
import { test } from 'node:test'

const origin = process.env.SITE_URL || 'http://localhost:3000'

async function readPage(path, status = 200) {
  const response = await fetch(new URL(path, origin))
  assert.equal(response.status, status, path)
  return response.text()
}

test('the project archive filters published project summaries by category', async () => {
  const projectLink = /href="\/projects\/personal-site"/
  assert.match(await readPage('/projects'), projectLink)
  const filtered = await readPage('/projects?category=practice')
  assert.match(filtered, projectLink)
  assert.match(filtered, /进行中/)
  assert.match(filtered, /GitHub 源码/)
  const empty = await readPage('/projects?category=life')
  assert.match(empty, /该分类暂无作品/)
  assert.doesNotMatch(empty, projectLink)
  await readPage('/projects?category=missing-example-category', 404)
})

test('the case study links its screenshots and public articles and rejects unknown slugs', async () => {
  const detail = await readPage('/projects/personal-site')
  assert.match(detail, /项目背景/)
  assert.match(detail, /技术架构/)
  assert.match(detail, /项目截图/)
  assert.match(detail, /href="\/api\/media\/file\/home-desktop.webp"/)
  assert.match(detail, /href="\/blog\/draft-to-publication"/)
  await readPage('/projects/missing-example-project', 404)
})

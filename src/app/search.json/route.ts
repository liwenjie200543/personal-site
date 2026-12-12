import { collectPages } from '@/lib/discovery'
import { getCMS } from '@/lib/public-content'
import english from '@/lib/english.json'

export const dynamic = 'force-dynamic'

const translations: Record<string, string> = english
const translation = (value: string) => Object.hasOwn(translations, value) ? translations[value] : undefined

type Term = number | { name: string }
type SearchItem = { title: string; slug: string; summary: string; category?: Term | null }

function entry({ title, slug, summary, category }: SearchItem, keywords: string[]) {
  const terms = category && typeof category === 'object' ? [category.name, ...keywords] : keywords
  return {
    title, slug, summary,
    titleEn: translation(title),
    summaryEn: translation(summary),
    keywords: terms.flatMap(term => [term, translation(term)]).filter(Boolean).join(' '),
  }
}

// The same public, language-neutral index serves the app and the static export.
export async function GET() {
  const cms = await getCMS()
  const query = {
    overrideAccess: false, depth: 1, limit: 200,
    populate: { categories: { name: true }, tags: { name: true } },
  } as const
  const fields = { title: true, slug: true, summary: true, category: true } as const
  const [projects, posts] = await Promise.all([
    collectPages(page => cms.find({
      ...query, page, collection: 'projects', sort: ['sortOrder', 'id'],
      select: { ...fields, stack: true },
    })),
    collectPages(page => cms.find({
      ...query, page, collection: 'posts', sort: ['-publishedAt', '-id'],
      draft: false, where: { _status: { equals: 'published' } },
      select: { ...fields, tags: true },
    })),
  ])
  return Response.json({
    projects: projects.map(project => entry(project, project.stack ?? [])),
    posts: posts.map(post => entry(post, (post.tags ?? []).flatMap(tag => typeof tag === 'object' ? [tag.name] : []))),
  }, { headers: { 'Cache-Control': 'no-store' } })
}

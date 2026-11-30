import type { MetadataRoute } from 'next'
import { languageHref } from '../lib/language'
import { getCMS } from '../lib/public-content'
import { collectPages, siteOrigin } from '../lib/discovery'

export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cms = await getCMS()
  const origin = siteOrigin()
  const [posts, projects] = await Promise.all([
    collectPages(page=>cms.find({collection:'posts',overrideAccess:false,draft:false,sort:'id',depth:1,limit:200,page,
      select:{slug:true,updatedAt:true,category:true,tags:true}})),
    collectPages(page=>cms.find({collection:'projects',overrideAccess:false,sort:'id',depth:0,limit:200,page,
      select:{slug:true,updatedAt:true}})),
  ])
  const taxonomy = new Set<string>()
  for (const post of posts) {
    if (typeof post.category==='object') taxonomy.add('/blog/category/'+encodeURIComponent(post.category.slug))
    for (const tag of post.tags ?? []) if (typeof tag==='object') taxonomy.add('/blog/tag/'+encodeURIComponent(tag.slug))
  }
  const pages = [
    ...['/','/projects','/blog','/about','/friends',...taxonomy].map(path=>({url:origin+path})),
    ...projects.map(p=>({url:origin+'/projects/'+encodeURIComponent(p.slug),lastModified:p.updatedAt})),
    ...posts.map(p=>({url:origin+'/blog/'+encodeURIComponent(p.slug),lastModified:p.updatedAt})),
  ]
  return pages.flatMap(page => [page, { ...page, url: origin + languageHref(new URL(page.url).pathname, 'en') }])
}

import { getCMS, getSettings } from '../../lib/public-content'
import { feedResponse, renderFeed, siteOrigin } from '../../lib/discovery'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const [cms, settings] = await Promise.all([getCMS(),getSettings()])
  const posts = await cms.find({collection:'posts',overrideAccess:false,draft:false,
    sort:['-publishedAt','-id'],limit:30,depth:1,
    select:{title:true,slug:true,summary:true,publishedAt:true,createdAt:true,category:true},
  })
  const xml = renderFeed(siteOrigin(),settings.title,settings.seo?.description || '近期发布的文章',
    posts.docs.map(p=>({title:p.title,slug:p.slug,summary:p.summary,date:p.publishedAt || p.createdAt,
      category:typeof p.category==='object' ? p.category.name : undefined})))
  return feedResponse(xml,request.headers.get('if-none-match'))
}

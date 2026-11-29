import { createHash } from 'node:crypto'

export function siteOrigin() {
  return new URL(process.env.SITE_URL!).origin
}

export function escapeXML(text: string) {
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/gu,'')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'",'&apos;')
}

type FeedItem = { title: string; summary: string; slug: string; date: string; category?: string }
export function renderFeed(site: string, title: string, description: string, posts: FeedItem[]) {
  const tag = (name: string, value: string) => '<'+name+'>'+escapeXML(value)+'</'+name+'>'
  const items = posts.map(post => {
    const link = site+'/blog/'+encodeURIComponent(post.slug)
    return '<item>'+tag('title',post.title)+tag('link',link)+tag('guid',link)+tag('description',post.summary)
      +tag('pubDate',new Date(post.date).toUTCString())+(post.category ? tag('category',post.category) : '')+'</item>'
  }).join('\n')
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
    +tag('title',title)+tag('link',site)+tag('description',description)+tag('language','zh-CN')
    +'<atom:link href="'+escapeXML(site+'/rss.xml')+'" rel="self" type="application/rss+xml"/>\n'+items+'</channel></rss>'
}

export function feedResponse(xml: string, ifNoneMatch: string | null) {
  const etag = '"'+createHash('sha256').update(xml).digest('base64url')+'"'
  const headers = { 'Content-Type':'application/rss+xml; charset=utf-8', 'Cache-Control':'public, no-cache, must-revalidate', 'ETag':etag }
  const tags = ifNoneMatch?.split(',').map(value=>value.trim().replace(/^W\//,''))
  return tags?.includes(etag) || tags?.includes('*') ? new Response(null,{status:304,headers}) : new Response(xml,{headers})
}

export async function collectPages<T>(query: (page:number)=>Promise<{docs:T[];nextPage?:number|null}>) {
  const docs:T[] = []
  let page:number|null = 1
  while (page !== null) {
    const result = await query(page)
    docs.push(...result.docs)
    page = result.nextPage ?? null
  }
  return docs
}

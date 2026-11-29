import type { MetadataRoute } from 'next'
import { siteOrigin } from '../lib/discovery'

export const dynamic = 'force-dynamic'
export default function robots(): MetadataRoute.Robots {
  return { rules:{userAgent:'*',allow:'/',disallow:['/admin','/api/','/preview/']}, sitemap:siteOrigin()+'/sitemap.xml' }
}

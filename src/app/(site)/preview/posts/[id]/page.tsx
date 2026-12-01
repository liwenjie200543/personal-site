import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { Article } from '../../../../../components/blog/Article'
import { articleModel } from '../../../../../lib/content-adapter'

export const dynamic = 'force-dynamic'
export const metadata = { title: '文章预览', robots: { index: false, follow: false } }
export default async function Preview({ params }: { params: Promise<{id:string}> }) {
  const { id } = await params
  if (!/^\d+$/.test(id)) notFound()
  const cms = await getPayload({ config })
  const { user } = await cms.auth({ headers: await headers() })
  if (!user) notFound()
  const post = await cms.findByID({ collection: 'posts', id: Number(id), draft: true, user, overrideAccess: false, disableErrors: true })
  if (!post) notFound()
  return <Article post={articleModel(post)} preview/>
}

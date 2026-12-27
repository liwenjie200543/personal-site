import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getCMS } from '@/lib/public-content'
import { Article } from '../../../../../components/blog/Article'
import { articleModel } from '../../../../../lib/content-adapter'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

const findPreview = cache(async (id: string) => {
  const postID = Number(id)
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(postID)) return null
  const cms = await getCMS()
  const { user } = await cms.auth({ headers: await headers() })
  if (!user) return null
  return cms.findByID({ collection: 'posts', id: postID, draft: true, user, overrideAccess: false, disableErrors: true })
})

export async function generateMetadata({ params }: Props) {
  const post = await findPreview((await params).id)
  return { title: post ? '文章预览' : '页面未找到', robots: { index: false, follow: false } }
}

export default async function Preview({ params }: Props) {
  const post = await findPreview((await params).id)
  if (!post) notFound()
  return <Article post={articleModel(post)} preview/>
}

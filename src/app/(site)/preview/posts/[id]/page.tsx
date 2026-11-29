import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { readPreviewPost } from '../../../../../lib/preview-post'
import { Article } from '../../../../../components/blog/Article'

export const dynamic = 'force-dynamic'
export const metadata = { title: '文章预览', robots: { index: false, follow: false } }
export default async function Preview({ params }: { params: Promise<{id:string}> }) {
  const post = await readPreviewPost((await params).id, await headers())
  if (!post) notFound()
  return <Article post={post} preview/>
}

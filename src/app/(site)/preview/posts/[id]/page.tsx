import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { RichText } from '@payloadcms/richtext-lexical/react'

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
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <p>管理员预览 · {post._status === 'draft' ? '草稿' : '已发布'}</p>
    <h1 className="my-6 text-4xl">{post.title}</h1><p>{post.summary}</p>
    {post.body && <RichText data={post.body}/>}
  </main>
}

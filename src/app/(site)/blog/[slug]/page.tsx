import { cache } from 'react'
import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import { pageMetadata } from '../../../../lib/page-metadata'
import {Article} from '../../../../components/blog/Article'
import {getCMS} from '../../../../lib/public-content'
import {adjacentPosts,readPost} from '../../../../lib/blog-queries'
import { articleModel } from '../../../../lib/content-adapter'

type Props = {params:Promise<{slug:string}>}
const findPost = cache(async (slug:string)=>readPost(await getCMS(),slug))
export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {slug} = await params
  const post = await findPost(slug)
  if (!post) notFound()
  return pageMetadata({
    path:'/blog/'+encodeURIComponent(slug), title:post.seo?.title || post.title,
    description:post.seo?.description || post.summary, cover:post.cover,
    article:{publishedTime:post.publishedAt, modifiedTime:post.updatedAt},
  })
}
export default async function PostPage({params}:Props) {
  const {slug} = await params
  const post = await findPost(slug)
  if (!post) notFound()
  const neighbors = await adjacentPosts(await getCMS(),post)
  return <Article post={articleModel(post)} {...neighbors}/>
}

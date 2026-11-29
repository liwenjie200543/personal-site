import type {Metadata} from 'next'
import { pageMetadata } from '../../../lib/page-metadata'
import { Archive } from '../../../components/blog/Archive'
import { archivePage } from '../../../lib/blog-queries'

type Props = {searchParams:Promise<{page?:string | string[]}>}
export async function generateMetadata({searchParams}:Props):Promise<Metadata> {
  const page = archivePage((await searchParams).page) ?? 1
  return pageMetadata({title:'博客', path:page===1 ? '/blog' : '/blog?page='+page})
}
export default async function Blog({searchParams}:Props) {
  return <Archive page={(await searchParams).page}/>
}

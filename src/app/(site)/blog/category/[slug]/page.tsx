import type { Metadata } from 'next'
import { Archive, archiveMetadata } from '../../../../../components/blog/Archive'

type Props = { params: Promise<{slug:string}>; searchParams: Promise<{page?:string|string[]}> }
export async function generateMetadata({params,searchParams}:Props): Promise<Metadata> {
  const [{slug},{page}] = await Promise.all([params,searchParams])
  return archiveMetadata({ term: { collection: 'categories', slug }, page })
}
export default async function Page({params,searchParams}: Props) {
  const [{slug},{page}] = await Promise.all([params,searchParams])
  return <Archive term={{collection:'categories',slug}} page={page}/>
}

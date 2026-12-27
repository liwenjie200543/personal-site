import type {Metadata} from 'next'
import { Archive, archiveMetadata } from '../../../components/blog/Archive'

type Props = {searchParams:Promise<{page?:string | string[]}>}
export async function generateMetadata({searchParams}:Props):Promise<Metadata> {
  return archiveMetadata({ page: (await searchParams).page })
}
export default async function Blog({searchParams}:Props) {
  return <Archive page={(await searchParams).page}/>
}

import { getSiteLanguage } from '@/lib/site-language'
import { MissingPage, MissingPageStyles } from '../../components/MissingPage'

export const metadata = { title: '页面未找到', other: { 'site-missing-page': 'true' } }

export default async function NotFound() {
  const { en } = await getSiteLanguage()
  return <><MissingPageStyles precedence="site" /><MissingPage en={en} /></>
}

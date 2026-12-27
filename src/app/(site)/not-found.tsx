import { getSiteLanguage } from '@/lib/site-language'
import { MissingPage, MissingPageStyles } from '../../components/MissingPage'

export async function generateMetadata() {
  const { t } = await getSiteLanguage()
  return { title: t('页面未找到'), other: { 'site-missing-page': 'true' } }
}

export default async function NotFound() {
  const { en } = await getSiteLanguage()
  return <><MissingPageStyles precedence="site" /><MissingPage en={en} /></>
}

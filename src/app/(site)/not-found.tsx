import { MissingPage, MissingPageStyles } from '../../components/MissingPage'

export const metadata = { title: '页面未找到', other: { 'site-missing-page': 'true' } }

export default function NotFound() {
  return <><MissingPageStyles precedence="site" /><MissingPage /></>
}

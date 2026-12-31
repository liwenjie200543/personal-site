import { CreateFirstUserView } from '@payloadcms/next/views'
import { ArrowUpRight } from 'lucide-react'
import type { AdminViewServerProps, ServerProps } from 'payload'
import english from '@/lib/english.json'
import { PixelIcon } from '../PixelIcon'
import './entry.css'

const translations: Record<string, string> = english

export async function EntryHeader({ i18n, payload }: Pick<ServerProps, 'i18n' | 'payload'>) {
  const en = i18n.language === 'en'
  const { title } = await payload.findGlobal({
    slug: 'site-settings',
    depth: 0,
    select: { title: true },
    overrideAccess: false,
  })
  const name = title?.trim() ? title : (en ? 'Personal site' : '个人网站')

  return (
    <header className="site-entry">
      <strong>
        <PixelIcon name="sail" />
        {en && Object.hasOwn(translations, name) ? translations[name] : name}
      </strong>
      <a href={en ? '/en' : '/'}>
        {en ? 'Back to site' : '返回网站'}
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </header>
  )
}

export function LoginHeading({ i18n }: Pick<ServerProps, 'i18n'>) {
  return <h1>{i18n.t('authentication:login')}</h1>
}

export function FirstUser(props: AdminViewServerProps) {
  return (
    <>
      <EntryHeader i18n={props.i18n} payload={props.payload} />
      <CreateFirstUserView {...props} />
    </>
  )
}

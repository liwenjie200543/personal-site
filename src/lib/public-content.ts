import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Media } from '../payload-types'

export const getCMS = cache(() => getPayload({ config }))
export const getProfile = cache(async () => (await getCMS()).findGlobal({slug:'profile', overrideAccess:false, depth:1}))
export const getSettings = cache(async () => (await getCMS()).findGlobal({slug:'site-settings', overrideAccess:false, depth:1}))

export async function getFooterFriends() {
  const cms = await getCMS()
  return cms.find({
    collection: 'friends',
    overrideAccess: false,
    depth: 0,
    sort: ['sortOrder', 'name'],
    limit: 4,
    select: { name: true, url: true },
  })
}

export function mediaFile(value: number | Media | null | undefined) {
  if (!value || typeof value !== 'object' || !value.url) return null
  const origin = new URL(process.env.SITE_URL!).origin
  const source = new URL(value.url, origin)
  if (source.origin !== origin || !source.pathname.startsWith('/api/media/file/')) return null
  return { ...value, url: source.pathname + source.search }
}

export function formatDate(value?: string | null, english = false) {
  if (!value) return ''
  return new Intl.DateTimeFormat(english ? 'en-US' : 'zh-CN', { year:'numeric', month:'short', day:'numeric', timeZone:'Asia/Shanghai' }).format(new Date(value))
}

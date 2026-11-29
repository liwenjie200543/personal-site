import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Media } from '../payload-types'

export const getCMS = cache(() => getPayload({ config }))
export const getProfile = cache(async () => (await getCMS()).findGlobal({slug:'profile', overrideAccess:false, depth:1}))
export const getSettings = cache(async () => (await getCMS()).findGlobal({slug:'site-settings', overrideAccess:false, depth:1}))

export function mediaFile(value: number | Media | null | undefined) {
  return value && typeof value === 'object' && value.url ? value : null
}

export function formatDate(value?: string | null) {
  if (!value) return ''
  return new Intl.DateTimeFormat('zh-CN', { year:'numeric', month:'short', day:'numeric', timeZone:'Asia/Shanghai' }).format(new Date(value))
}

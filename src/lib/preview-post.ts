import { getPayload } from 'payload'
import config from '@payload-config'

export async function readPreviewPost(id: string, headers: Headers) {
  if (!/^\d+$/.test(id)) return null
  const cms = await getPayload({ config })
  const { user } = await cms.auth({ headers })
  if (!user) return null
  return cms.findByID({ collection: 'posts', id: Number(id), draft: true, user, overrideAccess: false, disableErrors: true })
}

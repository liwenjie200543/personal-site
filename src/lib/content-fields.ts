import type { Access, Field, TextField } from 'payload'

export const signedIn: Access = ({ req }) => Boolean(req.user)
export const publicRead = { read: () => true, create: signedIn, update: signedIn, delete: signedIn }
export const publicGlobal = { read: () => true, update: signedIn }
export const slugField: TextField = {
  name: 'slug', type: 'text', required: true, unique: true, index: true,
  validate: value => typeof value === 'string' && /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(value)
    || '使用字母、数字或汉字，单词之间用短横线连接。',
}

export function validLink(value: string | null | undefined, internal = false) {
  if (!value) return true
  if (internal && /^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) return true
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}

export function linkField(name: string, label: string, internal = false, required = false): TextField {
  return { name, label, type: 'text', required, validate: value => validLink(value, internal) || '请输入有效的链接。' }
}

export const seo: Field = { name: 'seo', label: '搜索与分享', type: 'group', fields: [
  { name: 'title', label: 'SEO 标题', type: 'text' },
  { name: 'description', label: 'SEO 描述', type: 'textarea' },
] }
export const cover: Field = { name: 'cover', label: '封面', type: 'upload', relationTo: 'media' }
export const featured: Field = { name: 'featured', label: '精选', type: 'checkbox', defaultValue: false, index: true }
export const rank: Field = { name: 'sortOrder', label: '排序（小数值优先）', type: 'number', defaultValue: 0, index: true }

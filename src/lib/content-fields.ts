import { getTranslation } from '@payloadcms/translations'
import type { Access, Field, TextField } from 'payload'

export const text = (zh: string, en: string) => ({ zh, en })
export const names = (zh: string, singular: string, plural: string) => ({
  singular: text(zh, singular), plural: text(zh, plural),
})

export const signedIn: Access = ({ req }) => Boolean(req.user)
export const publicRead = { read: () => true, create: signedIn, update: signedIn, delete: signedIn }
export const publicGlobal = { read: () => true, update: signedIn }
export const slugField: TextField = {
  name: 'slug', label: text('网址标识', 'Slug'), type: 'text', required: true, unique: true, index: true,
  validate: (value, { req }) => typeof value === 'string' && /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(value)
    || getTranslation(text(
      '使用字母、数字或汉字，单词之间用短横线连接。',
      'Use letters or numbers and separate words with a single hyphen.',
    ), req.i18n),
}

export function validLink(value: string | null | undefined, internal = false) {
  if (!value) return true
  if (internal && /^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) return true
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}

export function linkField(name: string, label: TextField['label'], internal = false, required = false): TextField {
  return { name, label, type: 'text', required,
    validate: (value, { req }) => validLink(value, internal)
      || getTranslation(text('请输入有效的链接。', 'Enter a valid link.'), req.i18n) }
}

export const seo: Field = { name: 'seo', label: text('搜索与分享', 'Search and sharing'), type: 'group', fields: [
  { name: 'title', label: text('SEO 标题', 'SEO title'), type: 'text' },
  { name: 'description', label: text('SEO 描述', 'SEO description'), type: 'textarea' },
] }
export const cover: Field = { name: 'cover', label: text('封面', 'Cover image'), type: 'upload', relationTo: 'media' }
export const featured: Field = { name: 'featured', label: text('精选', 'Featured'), type: 'checkbox', defaultValue: false, index: true }
export const rank: Field = { name: 'sortOrder', label: text('排序（小数值优先）', 'Sort order (lowest first)'), type: 'number', defaultValue: 0, index: true }

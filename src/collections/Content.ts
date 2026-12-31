import type { CollectionConfig } from 'payload'
import path from 'node:path'
import { cover, featured, linkField, publicRead, rank, seo, slugField } from '../lib/content-fields'

export const Media: CollectionConfig = {
  slug: 'media', access: publicRead, labels: { singular: '媒体', plural: '媒体' },
  upload: {
    staticDir: path.resolve(process.env.MEDIA_DIR || 'media'),
    mimeTypes: ['image/jpeg','image/png','image/webp','image/avif','image/gif'],
    imageSizes: [{name: 'card', width: 800, withoutEnlargement: true}],
    adminThumbnail: 'card',
  },
  fields: [{ name: 'alt', label: '替代文本', type: 'text', required: true }],
}

function taxonomy(slug: 'categories' | 'tags', label: string): CollectionConfig {
  return { slug, labels: { singular: label, plural: label }, access: publicRead, admin: { useAsTitle: 'name' },
    fields: [{ name: 'name', type: 'text', label: '名称', required: true }, slugField] }
}
export const Categories = taxonomy('categories', '分类')
export const Tags = taxonomy('tags', '标签')

export const Posts: CollectionConfig = {
  slug: 'posts', labels: { singular: '文章', plural: '文章' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', '_status', 'publishedAt'],
    components: { edit: { editMenuItems: ['/components/admin/PostMenuAccessibility#PostMenuAccessibility'] } },
    preview: doc => doc.id ? '/preview/posts/' + encodeURIComponent(String(doc.id)) : null },
  access: { ...publicRead, read: ({ req }) => req.user ? true : { _status: { equals: 'published' } }, readVersions: ({ req }) => Boolean(req.user) },
  versions: { drafts: { autosave: { interval: 1800 } }, maxPerDoc: 30 },
  hooks: { beforeChange: [({ data, originalDoc }) => {
    if (data._status === 'published' && !data.publishedAt && !originalDoc?.publishedAt) data.publishedAt = new Date().toISOString()
    return data
  }] },
  fields: [
    { name: 'title', type: 'text', label: '标题', required: true }, slugField,
    { name: 'summary', label: '摘要', type: 'textarea', required: true }, cover,
    { name: 'body', type: 'richText', label: '正文', required: true },
    { name: 'category', label: '分类', type: 'relationship', relationTo: 'categories', required: true, index: true },
    { name: 'tags', label: '标签', type: 'relationship', relationTo: 'tags', hasMany: true },
    { name: 'publishedAt', label: '发布日期', type: 'date', index: true }, featured, seo,
    { name: 'relatedPosts', label: '相关文章', type: 'relationship', relationTo: 'posts', hasMany: true },
    { name: 'relatedProjects', label: '关联项目', type: 'relationship', relationTo: 'projects', hasMany: true },
  ],
}

export const Projects: CollectionConfig = {
  slug: 'projects', labels: { singular: '作品', plural: '作品' }, access: publicRead, admin: { useAsTitle: 'title' },
  fields: [
    { name: 'title', label: '项目名称', type: 'text', required: true }, slugField,
    { name: 'summary', label: '项目简介', type: 'textarea', required: true }, cover,
    { name: 'category', label: '分类', type: 'relationship', relationTo: 'categories', index: true },
    { name: 'status', label: '项目状态', type: 'select', required: true, defaultValue: 'active', options: [
      {label:'进行中', value:'active'}, {label:'已完成', value:'completed'}, {label:'已归档', value:'archived'},
    ] },
    { name: 'stack', label: '技术栈', type: 'text', hasMany: true }, featured, rank,
    { name: 'background', label: '项目背景', type: 'textarea' },
    { name: 'overview', label: '详细介绍', type: 'richText' },
    { name: 'features', label: '核心功能', type: 'textarea' },
    { name: 'architecture', label: '技术架构', type: 'textarea' },
    { name: 'implementation', label: '关键实现', type: 'textarea' },
    { name: 'challenges', label: '技术难点', type: 'textarea' },
    { name: 'results', label: '项目成果', type: 'textarea' },
    { name: 'gallery', label: '项目截图', type: 'upload', relationTo: 'media', hasMany: true },
    linkField('demoURL', '在线体验'), linkField('githubURL', 'GitHub'),
    { name: 'relatedPosts', label: '相关文章', type: 'relationship', relationTo: 'posts', hasMany: true }, seo,
  ],
}

export const Friends: CollectionConfig = {
  slug: 'friends', labels: { singular: '友链', plural: '友链' }, admin: { useAsTitle: 'name' },
  access: { ...publicRead, read: ({ req }) => req.user ? true : { visible: { equals: true } } },
  fields: [
    { name: 'name', label: '网站名称', type: 'text', required: true }, linkField('url', '网站地址', false, true),
    { name: 'logo', label: '网站头像', type: 'upload', relationTo: 'media' },
    { name: 'summary', label: '简介', type: 'textarea' }, rank,
    { name: 'visible', label: '公开显示', type: 'checkbox', defaultValue: true },
  ],
}

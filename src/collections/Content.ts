import type { CollectionConfig, Labels } from 'payload'
import path from 'node:path'
import { cover, featured, linkField, names, publicRead, rank, seo, slugField, text } from '../lib/content-fields'

export const Media: CollectionConfig = {
  slug: 'media', access: publicRead, labels: names('媒体', 'Media', 'Media'),
  upload: {
    staticDir: path.resolve(process.env.MEDIA_DIR || 'media'),
    mimeTypes: ['image/jpeg','image/png','image/webp','image/avif','image/gif'],
    imageSizes: [{name: 'card', width: 800, withoutEnlargement: true}],
    adminThumbnail: 'card',
  },
  fields: [{ name: 'alt', label: text('替代文本', 'Alt text'), type: 'text', required: true }],
}

function taxonomy(slug: 'categories' | 'tags', labels: Labels): CollectionConfig {
  return { slug, labels, access: publicRead, admin: { useAsTitle: 'name' },
    fields: [{ name: 'name', type: 'text', label: text('名称', 'Name'), required: true }, slugField] }
}
export const Categories = taxonomy('categories', names('分类', 'Category', 'Categories'))
export const Tags = taxonomy('tags', names('标签', 'Tag', 'Tags'))

export const Posts: CollectionConfig = {
  slug: 'posts', labels: names('文章', 'Post', 'Posts'),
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
    { name: 'title', type: 'text', label: text('标题', 'Title'), required: true }, slugField,
    { name: 'summary', label: text('摘要', 'Summary'), type: 'textarea', required: true }, cover,
    { name: 'body', type: 'richText', label: text('正文', 'Body'), required: true },
    { name: 'category', label: text('分类', 'Category'), type: 'relationship', relationTo: 'categories', required: true, index: true },
    { name: 'tags', label: text('标签', 'Tags'), type: 'relationship', relationTo: 'tags', hasMany: true },
    { name: 'publishedAt', label: text('发布日期', 'Publication date'), type: 'date', index: true }, featured, seo,
    { name: 'relatedPosts', label: text('相关文章', 'Related posts'), type: 'relationship', relationTo: 'posts', hasMany: true },
    { name: 'relatedProjects', label: text('关联项目', 'Related projects'), type: 'relationship', relationTo: 'projects', hasMany: true },
  ],
}

export const Projects: CollectionConfig = {
  slug: 'projects', labels: names('作品', 'Project', 'Projects'), access: publicRead, admin: { useAsTitle: 'title' },
  fields: [
    { name: 'title', label: text('项目名称', 'Project name'), type: 'text', required: true }, slugField,
    { name: 'summary', label: text('项目简介', 'Summary'), type: 'textarea', required: true }, cover,
    { name: 'category', label: text('分类', 'Category'), type: 'relationship', relationTo: 'categories', index: true },
    { name: 'status', label: text('项目状态', 'Status'), type: 'select', required: true, defaultValue: 'active', options: [
      { label: text('进行中', 'Active'), value: 'active' },
      { label: text('已完成', 'Completed'), value: 'completed' },
      { label: text('已归档', 'Archived'), value: 'archived' },
    ] },
    { name: 'stack', label: text('技术栈', 'Tech stack'), type: 'text', hasMany: true }, featured, rank,
    { name: 'background', label: text('项目背景', 'Background'), type: 'textarea' },
    { name: 'overview', label: text('详细介绍', 'Overview'), type: 'richText' },
    { name: 'features', label: text('核心功能', 'Key features'), type: 'textarea' },
    { name: 'architecture', label: text('技术架构', 'Architecture'), type: 'textarea' },
    { name: 'implementation', label: text('关键实现', 'Implementation details'), type: 'textarea' },
    { name: 'challenges', label: text('技术难点', 'Technical challenges'), type: 'textarea' },
    { name: 'results', label: text('项目成果', 'Results'), type: 'textarea' },
    { name: 'gallery', label: text('项目截图', 'Screenshots'), type: 'upload', relationTo: 'media', hasMany: true },
    linkField('demoURL', text('在线体验', 'Live demo')), linkField('githubURL', 'GitHub'),
    { name: 'relatedPosts', label: text('相关文章', 'Related posts'), type: 'relationship', relationTo: 'posts', hasMany: true }, seo,
  ],
}

export const Friends: CollectionConfig = {
  slug: 'friends', labels: names('友链', 'Friend', 'Friends'), admin: { useAsTitle: 'name' },
  access: { ...publicRead, read: ({ req }) => req.user ? true : { visible: { equals: true } } },
  fields: [
    { name: 'name', label: text('网站名称', 'Site name'), type: 'text', required: true },
    linkField('url', text('网站地址', 'Site URL'), false, true),
    { name: 'logo', label: text('网站头像', 'Site icon'), type: 'upload', relationTo: 'media' },
    { name: 'summary', label: text('简介', 'Summary'), type: 'textarea' }, rank,
    { name: 'visible', label: text('公开显示', 'Show publicly'), type: 'checkbox', defaultValue: true },
  ],
}

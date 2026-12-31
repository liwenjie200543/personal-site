import { getTranslation } from '@payloadcms/translations'
import type { GlobalConfig } from 'payload'
import { linkField, names, publicGlobal, seo, text } from '../lib/content-fields'

export const Profile: GlobalConfig = {
  slug: 'profile', label: text('个人资料', 'Profile'), access: publicGlobal, fields: [
    { name: 'name', label: text('姓名', 'Name'), type: 'text', required: true, defaultValue: 'Li Wenjie' },
    { name: 'avatar', label: text('头像', 'Avatar'), type: 'upload', relationTo: 'media' },
    { name: 'tagline', label: text('一句话介绍', 'Tagline'), type: 'text' },
    { name: 'role', label: text('个人定位', 'Role'), type: 'text' },
    { name: 'bio', label: text('个人简介', 'Bio'), type: 'textarea' },
    { name: 'education', label: text('教育背景', 'Education'), type: 'textarea' },
    { name: 'directions', label: text('技术方向', 'Specialties'), type: 'text', hasMany: true },
    { name: 'skills', label: text('技术能力', 'Technical skills'), type: 'text', hasMany: true },
    { name: 'focus', label: text('关注领域', 'Areas of focus'), type: 'textarea' },
    { name: 'interests', label: text('个人兴趣', 'Interests'), type: 'textarea' },
    linkField('resumeURL', text('简历地址', 'Resume URL')), linkField('githubURL', 'GitHub'), linkField('linkedinURL', 'LinkedIn'),
    { name: 'email', label: text('邮箱', 'Email'), type: 'email' },
  ],
}

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings', label: text('网站设置', 'Site settings'), access: publicGlobal, fields: [
    { name: 'title', label: text('网站名称', 'Site name'), type: 'text', required: true, defaultValue: 'Li Wenjie' },
    { name: 'logo', label: text('标志', 'Logo'), type: 'upload', relationTo: 'media' },
    { name: 'favicon', label: text('浏览器图标', 'Favicon'), type: 'upload', relationTo: 'media' },
    { name: 'navigation', label: text('导航', 'Navigation'), type: 'array',
      labels: names('导航项', 'Navigation item', 'Navigation items'),
      defaultValue: [
        {label:'作品',url:'/projects'}, {label:'博客',url:'/blog'}, {label:'关于',url:'/about'}, {label:'友链',url:'/friends'},
      ],
      fields: [
        { name: 'label', label: text('文字', 'Text'), type: 'text', required: true },
        linkField('url', text('地址', 'URL'), true, true),
      ] },
    { name: 'footer', label: text('页脚文字', 'Footer text'), type: 'text' }, seo,
  ],
}

const sections = [
  { label: text('个人介绍', 'Introduction'), value: 'intro' },
  { label: text('精选作品', 'Featured projects'), value: 'projects' },
  { label: text('开源贡献', 'Open source contributions'), value: 'contributions' },
  { label: text('最新文章', 'Latest posts'), value: 'posts' },
  { label: text('近期动态', 'Recent updates'), value: 'updates' },
]
export const HomePage: GlobalConfig = {
  slug: 'home-page', label: text('首页设置', 'Homepage'), access: publicGlobal, fields: [
    { name: 'sections', label: text('模块（拖动排序）', 'Sections (drag to reorder)'), type: 'array',
      labels: names('模块', 'Section', 'Sections'), maxRows: sections.length,
      defaultValue: sections.map(({value}) => ({kind:value,visible:true})),
      validate: (rows, { req }) => {
        const kinds = (rows ?? []).map(row => (row as {kind?: string}).kind)
        return new Set(kinds).size === kinds.length
          || getTranslation(text('每个模块只能添加一次。', 'Add each section only once.'), req.i18n)
      },
      fields: [
        { name: 'kind', label: text('模块', 'Section'), type: 'select', required: true, options: sections },
        { name: 'visible', label: text('显示', 'Visible'), type: 'checkbox', defaultValue: true },
      ] },
    { name: 'projects', label: text('精选作品', 'Featured projects'), type: 'relationship', relationTo: 'projects', hasMany: true },
    { name: 'posts', label: text('精选文章', 'Featured posts'), type: 'relationship', relationTo: 'posts', hasMany: true },
    { name: 'contributions', label: text('开源贡献', 'Open source contributions'), type: 'array',
      labels: names('贡献', 'Contribution', 'Contributions'),
      fields: [
        { name: 'project', label: text('项目', 'Project'), type: 'text', required: true },
        { name: 'summary', label: text('贡献说明', 'Description'), type: 'textarea', required: true },
        linkField('prURL', text('PR 地址', 'Pull request URL')),
        { name: 'result', label: text('成果', 'Result'), type: 'text' },
      ] },
    { name: 'updates', label: text('近期动态', 'Recent updates'), type: 'array',
      labels: names('动态', 'Update', 'Updates'),
      fields: [
        { name: 'date', label: text('日期', 'Date'), type: 'date', required: true },
        { name: 'text', label: text('内容', 'Content'), type: 'textarea', required: true },
      ] },
  ],
}

import type { GlobalConfig } from 'payload'
import { linkField, publicGlobal, seo } from '../lib/content-fields'

export const Profile: GlobalConfig = {
  slug: 'profile', label: '个人资料', access: publicGlobal, fields: [
    { name: 'name', label: '姓名', type: 'text', required: true, defaultValue: 'Li Wenjie' },
    { name: 'avatar', label: '头像', type: 'upload', relationTo: 'media' },
    { name: 'tagline', label: '一句话介绍', type: 'text' },
    { name: 'role', label: '个人定位', type: 'text' },
    { name: 'bio', label: '个人简介', type: 'textarea' },
    { name: 'education', label: '教育背景', type: 'textarea' },
    { name: 'directions', label: '技术方向', type: 'text', hasMany: true },
    { name: 'skills', label: '技术能力', type: 'text', hasMany: true },
    { name: 'focus', label: '关注领域', type: 'textarea' },
    { name: 'interests', label: '个人兴趣', type: 'textarea' },
    linkField('resumeURL', '简历地址'), linkField('githubURL', 'GitHub'), linkField('linkedinURL', 'LinkedIn'),
    { name: 'email', label: '邮箱', type: 'email' },
  ],
}

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings', label: '网站设置', access: publicGlobal, fields: [
    { name: 'title', label: '网站名称', type: 'text', required: true, defaultValue: 'Li Wenjie' },
    { name: 'logo', label: '标志', type: 'upload', relationTo: 'media' },
    { name: 'favicon', label: '浏览器图标', type: 'upload', relationTo: 'media' },
    { name: 'navigation', label: '导航', type: 'array', defaultValue: [
      {label:'作品',url:'/projects'}, {label:'博客',url:'/blog'}, {label:'关于',url:'/about'}, {label:'友链',url:'/friends'},
    ], fields: [{name:'label',label:'文字',type:'text',required:true}, linkField('url','地址',true,true)] },
    { name: 'footer', label: '页脚文字', type: 'text' }, seo,
  ],
}

const sections = [
  { label: '个人介绍', value: 'intro' }, { label: '精选作品', value: 'projects' },
  { label: '开源贡献', value: 'contributions' }, { label: '最新文章', value: 'posts' }, { label: '近期动态', value: 'updates' },
]
export const HomePage: GlobalConfig = {
  slug: 'home-page', label: '首页设置', access: publicGlobal, fields: [
    { name: 'sections', label: '模块（拖动排序）', type: 'array', maxRows: sections.length,
      defaultValue: sections.map(({value}) => ({kind:value,visible:true})),
      validate: rows => {
        const kinds = (rows ?? []).map(row => (row as {kind?: string}).kind)
        return new Set(kinds).size === kinds.length || '每个模块只能添加一次。'
      },
      fields: [{name:'kind',label:'模块',type:'select',required:true,options:sections},
        {name:'visible',label:'显示',type:'checkbox',defaultValue:true}] },
    { name: 'projects', label: '精选作品', type: 'relationship', relationTo: 'projects', hasMany: true },
    { name: 'posts', label: '精选文章', type: 'relationship', relationTo: 'posts', hasMany: true },
    { name: 'contributions', label: '开源贡献', type: 'array', fields: [
      {name:'project',label:'项目',type:'text',required:true}, {name:'summary',label:'贡献说明',type:'textarea',required:true},
      linkField('prURL','PR 地址'), {name:'result',label:'成果',type:'text'},
    ] },
    { name: 'updates', label: '近期动态', type: 'array', fields: [
      {name:'date',label:'日期',type:'date',required:true}, {name:'text',label:'内容',type:'textarea',required:true},
    ] },
  ],
}

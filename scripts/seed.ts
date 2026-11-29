import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { paragraphs } from '../src/lib/paragraphs'

// A one-shot command must not attach to a running Next.js hot-reload socket.
process.env.DISABLE_PAYLOAD_HMR = 'true'
const cms = await getPayload({ config })
try {
  const category = await cms.find({ collection: 'categories', where: {slug:{equals:'practice'}}, limit:1 })
  if (!category.docs[0]) throw new Error('先执行迁移，并确认技术实践分类的 slug 为 practice。')
  let project = (await cms.find({ collection:'projects', where:{slug:{equals:'personal-site'}}, limit:1 })).docs[0]
  if (!project) project = await cms.create({ collection:'projects', data:{
    title:'Personal Site', slug:'personal-site', summary:'个人网站的公开开发仓库，将作品展示、技术写作和内容管理放进同一个应用。',
    category:category.docs[0].id, stack:['Next.js','Payload CMS','PostgreSQL'], status:'active', featured:true,
    githubURL:'https://github.com/liwenjie200543/personal-site',
    background:'文章、作品和站点资料各有不同的编辑需求。这个仓库用一套后台维护这些内容。',
    architecture:'Next.js 同时提供公开页面和 Payload 后台。PostgreSQL 保存结构化数据，媒体文件由独立目录持久化。',
  }})
  if (!project.cover && project.githubURL === 'https://github.com/liwenjie200543/personal-site') {
    const filePath = fileURLToPath(new URL('../docs/qa/home-desktop.webp', import.meta.url))
    const found = await cms.find({collection:'media',where:{filename:{equals:'home-desktop.webp'}},limit:1})
    const cover = found.docs[0] || await cms.create({collection:'media',data:{alt:'Personal Site 桌面首页实机截图'},filePath})
    await cms.update({collection:'projects',id:project.id,data:{cover:cover.id,gallery:[cover.id]}})
  }
  const existing = await cms.count({collection:'posts',where:{slug:{equals:'draft-to-publication'}}})
  if (!existing.totalDocs) await cms.create({collection:'posts', data:{
    title:'从草稿到发布，内容经历了什么？', slug:'draft-to-publication', featured:true,
    summary:'示例文章 · 用一条发布流程理解草稿、预览和访客看到的版本。',
    category:category.docs[0].id, relatedProjects:[project.id], _status:'published',
    body:paragraphs('这是一篇可替换的示例文章。','保存草稿后，编辑者可以在后台预览内容。公开列表只读取已发布的版本。','发布之后再修改文章，可以先保存新的草稿；访客仍然阅读已经发布的版本。'),
  }})
  console.log('示例内容已就绪。')
} finally { await cms.destroy() }

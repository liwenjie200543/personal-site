import { fileURLToPath } from 'node:url'
import { getPayload, type Payload } from 'payload'
import config from '../src/payload.config'
import { demoArticle } from './demo-article'
import { seedResponsiveImageNote } from './responsive-image-note'
import { starterProjects, contributions, type StarterProject } from './portfolio-content'

const completedKey = 'personal-site:starter-content:v1'

async function createProject(cms: Payload, project: StarterProject, category: number) {
  const {data, images} = project
  const match = await cms.find({collection:'projects',where:{slug:{equals:data.slug}},limit:1,depth:0})
  if (match.docs[0]) return match.docs[0]
  const gallery = []
  for (const {filename, alt, source} of images) {
    const media = await cms.find({collection:'media',where:{filename:{equals:filename}},limit:1})
    const image = media.docs[0] ?? await cms.create({
      collection:'media', data:{alt},
      filePath:fileURLToPath(new URL(source ?? '../docs/qa/'+filename, import.meta.url)),
    })
    gallery.push(image.id)
  }
  return cms.create({collection:'projects',data:{...data,category,cover:gallery[0],gallery}})
}

async function seed(cms: Payload) {
  // Keep editorial deletions, cleared fields, and renamed slugs on subsequent runs.
  if (await cms.kv.has(completedKey)) return
  const categories = await cms.find({collection:'categories',limit:0,pagination:false,depth:0})
  const categoryID = (slug:string) => {
    const category = categories.docs.find(item=>item.slug===slug)
    if (!category) throw new Error('Missing starter category: '+slug)
    return category.id
  }
  const projects = []
  for (const project of starterProjects) {
    projects.push(await createProject(cms,project,categoryID(project.category)))
  }
  const site = projects.find(project=>project.slug==='personal-site')
  if (!site) throw new Error('Missing starter project: personal-site')
  if (!(await cms.count({collection:'posts',where:{slug:{equals:'draft-to-publication'}}})).totalDocs) {
    await cms.create({collection:'posts',data:{
      title:'从草稿到发布，内容经历了什么？',slug:'draft-to-publication',featured:true,
      summary:'示例文章 · 用一条发布流程理解草稿、预览和访客看到的版本。',
      category:categoryID('practice'),relatedProjects:[site.id],_status:'published',body:demoArticle(),
    }})
  }
  await seedResponsiveImageNote(cms, categoryID('practice'), site.id)
  const home = await cms.findGlobal({slug:'home-page',depth:0})
  if (!home.updatedAt) {
    await cms.updateGlobal({slug:'home-page',data:{
      projects: projects.map(item=>item.id), contributions,
      updates: [{date:'2026-11-29T18:50:40Z',text:'博客归档、富文本阅读和草稿预览已随 PR #15 合入站点主分支。'}],
    }})
  }
  const profile = await cms.findGlobal({slug:'profile',depth:0})
  if (!profile.updatedAt) {
    const filename = 'github-avatar.webp'
    const existing = await cms.find({collection:'media',where:{filename:{equals:filename}},limit:1})
    const avatar = existing.docs[0] ?? await cms.create({
      collection:'media', data:{alt:'Wenjie 的 GitHub 头像'},
      filePath:fileURLToPath(new URL('./'+filename, import.meta.url)),
    })
    await cms.updateGlobal({slug:'profile',data:{
      name:'Wenjie Li', avatar:avatar.id, role:'AI 应用与 Agent 开发者',
      bio:'我开发 AI 应用和 Agent 运行时。做 KuseCode 时，我把注意力放在工具怎样被调用、上下文怎样组织，以及怎样通过执行记录复盘一次任务。',
      skills:['TypeScript','React','Python'],
      directions:['Agent 运行时','上下文工程','工具调用与 MCP'],
      focus:'我关注 Agent 的可观测性和评测，也关注用检索增强生成（RAG）和 Text-to-SQL 帮助用户查找数据。',
      githubURL:'https://github.com/liwenjie200543',
      email:'liwenjie043@gmail.com',
      tagline:'我开发终端编码工具 KuseCode，也向开源项目提交改动。这里收录作品和实现过程。',
    }})
  }
  const settings = await cms.findGlobal({slug:'site-settings',depth:0})
  if (!settings.updatedAt) await cms.updateGlobal({slug:'site-settings',data:{title:'李文杰'}})
  await cms.kv.set(completedKey,true)
}

process.env.DISABLE_PAYLOAD_HMR = 'true'
const cms = await getPayload({config})
try {
  await seed(cms)
  console.log('示例内容已就绪。')
} finally { await cms.destroy() }

import { fileURLToPath } from 'node:url'
import { getPayload, type Payload } from 'payload'
import config from '../src/payload.config'
import { demoArticle } from './demo-article'
import { starterProjects, contributions, type StarterProject } from './portfolio-content'

const completedKey = 'personal-site:starter-content:v1'

async function createProject(cms: Payload, project: StarterProject, category: number) {
  const {data, images} = project
  const match = await cms.find({collection:'projects',where:{slug:{equals:data.slug}},limit:1,depth:0})
  if (match.docs[0]) return match.docs[0]
  const gallery = []
  for (const {filename, alt} of images) {
    const media = await cms.find({collection:'media',where:{filename:{equals:filename}},limit:1})
    const image = media.docs[0] ?? await cms.create({
      collection:'media', data:{alt},
      filePath:fileURLToPath(new URL('../docs/qa/'+filename, import.meta.url)),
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
  const home = await cms.findGlobal({slug:'home-page',depth:0})
  if (!home.updatedAt) {
    await cms.updateGlobal({slug:'home-page',data:{
      projects: projects.map(item=>item.id), contributions,
      updates: [{date:'2026-11-29T18:50:40Z',text:'博客归档、富文本阅读和草稿预览已随 PR #15 合入站点主分支。'}],
    }})
  }
  const profile = await cms.findGlobal({slug:'profile',depth:0})
  if (!profile.updatedAt) {
    await cms.updateGlobal({slug:'profile',data:{
      githubURL:'https://github.com/liwenjie200543',
      tagline:'我开发终端编码工具 KuseCode，也向开源项目提交改动。这里收录作品和实现过程。',
    }})
  }
  await cms.kv.set(completedKey,true)
}

process.env.DISABLE_PAYLOAD_HMR = 'true'
const cms = await getPayload({config})
try {
  await seed(cms)
  console.log('示例内容已就绪。')
} finally { await cms.destroy() }

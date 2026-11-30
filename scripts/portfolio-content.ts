import type { RequiredDataFromCollectionSlug } from 'payload'
import type { HomePage } from '../src/payload-types'

type StarterImage = { filename: string; alt: string; source?: string }

export type StarterProject = {
  category: string
  images: [StarterImage, ...StarterImage[]]
  data: RequiredDataFromCollectionSlug<'projects'>
}

export const starterProjects: StarterProject[] = [
  {
    category:'projects-open-source',
    images:[
      {filename:'kusecode-terminal.webp', alt:'KuseCode 离线终端的 /help 命令列表，状态栏显示 ready · mock'},
      {filename:'kusecode-source.webp', alt:'KuseCode 的 trace.ts 源码摘录，按事件记录工具调用和错误'},
    ],
    data:{
      title:'KuseCode', slug:'kusecode', summary:'一个在终端运行的编码代理。Pi SDK 驱动执行循环，KuseCode 处理工具权限、上下文压缩和会话恢复。',
      stack:['TypeScript','Node.js','Pi Agent SDK'], status:'active', featured:true, sortOrder:0,
      githubURL:'https://github.com/liwenjie200543/KuseCode',
      features:'支持交互式终端、单次任务与继续会话。工具调用、错误和用量信息可以从会话日志中回看。',
      architecture:'模型交互和工具分派使用 pi-agent-core，项目在执行前后接入权限检查、结果截断与会话记录。',
      implementation:'每次会话写入 JSONL 事件日志。traceOf 按时间顺序遍历事件，提取工具调用、错误与用量信息。',
    },
  },
  {
    category:'practice', images:[
      {filename:'portfolio-cover.webp', source:'../public/images/portfolio-cover.webp', alt:'Personal Site 新版首页，个人介绍与精选项目并列展示'},
      {filename:'home-desktop.webp', alt:'改版前的 Personal Site 桌面首页'},
    ],
    data:{
      title:'Personal Site', slug:'personal-site', summary:'个人网站的公开开发仓库，将作品展示、技术写作和内容管理放进同一个应用。',
      stack:['Next.js','Payload CMS','PostgreSQL'], status:'active', featured:true, sortOrder:1,
      githubURL:'https://github.com/liwenjie200543/personal-site',
      background:'文章、作品和站点资料各有不同的编辑需求。这个仓库用一套后台维护这些内容。',
      architecture:'Next.js 同时提供公开页面和 Payload 后台。PostgreSQL 保存结构化数据，媒体文件由独立目录持久化。',
    },
  },
]

export const contributions: NonNullable<HomePage['contributions']> = [
  {
    project:'Apache Magpie',
    summary:'提取只读策略解析模块，让策略文件发现与读取共用实现，并为分发副本增加一致性检查。',
    prURL:'https://github.com/apache/magpie/pull/2499',result:'2026.11.29 合入 main',
  },
  {
    project:'assistant-ui',
    summary:'将终端差异视图的增删行配对限制在同一变更块内，修正跨块配对引起的词级高亮错误。',
    prURL:'https://github.com/assistant-ui/assistant-ui/pull/10773',result:'2026.11.25 合入 main',
  },
  {
    project:'OpenHands',
    summary:'为容器入口增加 agent-server 存活探测，服务持续失联时以非零状态退出，供重启策略处理。',
    prURL:'https://github.com/OpenHands/OpenHands/pull/19275',result:'2026.11.06 合入 main',
  },
]

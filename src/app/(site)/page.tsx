import Image from 'next/image'
import { pageMetadata } from '../../lib/page-metadata'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { getCMS, getProfile, mediaFile, formatDate } from '../../lib/public-content'
import { Contacts, Picture, PostEntry, ProjectEntry } from '../../components/SiteContent'

export const generateMetadata = () => pageMetadata({path:'/'})

function Section({title,href,link,children}: {title:string;href?:string;link?:string;children:ReactNode}) {
  return <section className="home-section"><div className="section-heading"><h2>{title}</h2>{href && <Link href={href}>{link}</Link>}</div>{children}</section>
}

export default async function Home() {
  const [cms,profile] = await Promise.all([getCMS(),getProfile()])
  const [home, latest, featured] = await Promise.all([
    cms.findGlobal({slug:'home-page',overrideAccess:false,depth:2}),
    cms.find({collection:'posts',overrideAccess:false,limit:4,sort:'-publishedAt',depth:1}),
    cms.find({collection:'projects',overrideAccess:false,where:{featured:{equals:true}},limit:3,sort:'sortOrder',depth:1}),
  ])
  const pinnedProjects = (home.projects || []).filter(p=>typeof p==='object')
  const pinnedPosts = (home.posts || []).filter(p=>typeof p==='object').filter(p=>p._status==='published')
  const projects = pinnedProjects.length ? pinnedProjects : featured.docs
  const posts = [...new Map([...pinnedPosts,...latest.docs].map(p=>[p.id,p])).values()].slice(0,4)
  const avatar = mediaFile(profile.avatar)
  const modules: Record<string,ReactNode> = {
    intro: <section className="hero"><div className="hero-copy">
      <div className="hero-kicker">{avatar ? <Picture media={avatar}/> : <span className="small-rule"/>}{profile.role || '个人作品集'}</div>
      <h1>{profile.name}<i aria-hidden="true">.</i></h1>
      <p>{profile.tagline || '这里收录我的技术作品、开发手记与开源记录。'}</p>
      <div className="hero-actions"><Link className="primary" href="/projects">浏览作品</Link><Link className="secondary" href="/blog">阅读博客</Link></div>
      <Contacts profile={profile}/>
    </div><div className="hero-art"><Image src="/images/workstation.webp" alt="复古计算机与键盘的工作台题图" width={960} height={720} priority sizes="(max-width: 740px) 100vw, 48vw"/></div></section>,
    projects: <Section title="精选作品" href="/projects" link="全部作品">{projects.length ? projects.map(p=><ProjectEntry key={p.id} project={p}/>) : <p className="empty">精选作品整理中。</p>}</Section>,
    posts: <Section title="最新文章" href="/blog" link="文章归档">{posts.length ? posts.map(p=><PostEntry key={p.id} post={p}/>) : <p className="empty">文章整理中。</p>}</Section>,
    contributions:<Section title="开源贡献">{home.contributions?.length ? home.contributions.map(c=><article className="note-row" key={c.id || c.project}><h3>{c.project}</h3><div><p>{c.summary}</p><p>{c.result}</p>{c.prURL && <a href={c.prURL}>查看 PR</a>}</div></article>) : <p className="empty">暂无公开的贡献记录。</p>}</Section>,
    updates:<Section title="近期动态">{home.updates?.length ? home.updates.map(u=><div className="note-row" key={u.id || u.date}><time dateTime={u.date}>{formatDate(u.date)}</time><p>{u.text}</p></div>) : <p className="empty">暂无近期动态。</p>}</Section>,
  }
  return <main className="wrap">{home.sections?.filter(s=>s.visible).map(s=><div key={s.kind}>{modules[s.kind]}</div>)}</main>
}

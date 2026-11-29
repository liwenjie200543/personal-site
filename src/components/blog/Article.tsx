import Link from 'next/link'
import { LinkJSXConverter, RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { articleOutline } from '../../lib/blog-outline'
import { highlightCode } from '../../lib/blog-highlight'
import { formatDate, mediaFile } from '../../lib/public-content'
import type { Post } from '../../payload-types'
import { Picture } from '../SiteContent'
import { CopyButton } from '../SiteControls'
import { ArticleOutline } from './ArticleOutline'
import { ReadingScrollRegion } from './ReadingScrollRegion'
import './blog.css'

type NearbyPost = Pick<Post,'id'|'slug'|'title'>
interface Props {
  post:Post
  preview?:boolean
  older?:NearbyPost
  newer?:NearbyPost
}

function CodeSample({code,language}:{code:string;language:string}) {
  const html = highlightCode(code,language)
  return <figure className="blog-code">
    <figcaption><span>{language || '代码'}</span><CopyButton text={code} label="复制代码"/></figcaption>
    <ReadingScrollRegion as="pre" label="代码示例">{html !== null
      ? <code dangerouslySetInnerHTML={{__html:html}}/>
      : <code>{code}</code>}</ReadingScrollRegion>
  </figure>
}
export function Article({post,preview,older,newer}: Props) {
  const cover = mediaFile(post.cover)
  const date = post.publishedAt || post.createdAt
  const {headings, ids} = articleOutline(post.body?.root.children ?? [])
  const related = (post.relatedPosts ?? []).filter(p=>typeof p==='object').filter(p=>p._status==='published' && p.id!==post.id)
  const projects = (post.relatedProjects ?? []).filter(p=>typeof p==='object')
  const postURL = '/blog/'+encodeURIComponent(post.slug)
  const converters:JSXConvertersFunction = ({defaultConverters})=>({
    ...defaultConverters,
    ...LinkJSXConverter({internalDocToHref:({linkNode})=>{
      const doc=linkNode.fields.doc
      if (doc && typeof doc.value==='object' && doc.value && 'slug' in doc.value && typeof doc.value.slug==='string') {
        const paths:Record<string,string> = {posts:'/blog/',projects:'/projects/',categories:'/blog/category/',tags:'/blog/tag/'}
        if (paths[doc.relationTo]) return paths[doc.relationTo]+encodeURIComponent(doc.value.slug)
      }
      return '/blog'
    }}),
    table:({node,nodesToJSX})=>(
      <ReadingScrollRegion as="div" className="lexical-table-container" label="文章表格">
        <table className="lexical-table"><tbody>{nodesToJSX({nodes:node.children})}</tbody></table>
      </ReadingScrollRegion>
    ),
    heading:({node,nodesToJSX})=>{
      const Tag = (['h2','h3','h4','h5','h6'] as const).find(tag=>tag===node.tag) || 'h2'
      return <Tag id={ids.get(node)}>{nodesToJSX({nodes:node.children})}</Tag>
    },
    blocks:{ Code:({node}: {node:{fields:{code?:string;language?:string}}})=><CodeSample code={String(node.fields.code ?? '')} language={String(node.fields.language ?? '')}/> },
  })
  return <main className="wrap blog-article">
    <article>
      <header className="article-heading">
        <div className="eyeline"><Link href="/blog">博客</Link>
          {typeof post.category==='object' && post.category && <Link href={'/blog/category/'+encodeURIComponent(post.category.slug)}>{post.category.name}</Link>}
          {preview && <span>管理员预览 · {post._status==='draft'?'草稿':'已发布'}</span>}
        </div>
        <h1>{post.title || '无标题草稿'}</h1>
        <p className="article-deck">{post.summary}</p>
        <div className="article-meta">
          <time dateTime={date}>{formatDate(date)}</time>
          {post.featured && <span>精选</span>}
          {!preview && <CopyButton text={new URL(postURL,process.env.SITE_URL).href} label="复制分享链接"/>}
        </div>
        {post.tags?.length ? <nav className="tags" aria-label="文章标签">{post.tags.map(t=>typeof t==='object' && <Link key={t.id} href={'/blog/tag/'+encodeURIComponent(t.slug)}>#{t.name}</Link>)}</nav> : null}
      </header>
      {cover && <Picture className="article-cover" media={cover} sizes="(max-width: 740px) calc(100vw - 36px), min(91vw, 960px)"/>}
      <div className="article-spread">
        <ArticleOutline headings={headings}/>
        <div className="article-column">
          {post.body && <RichText className="blog-prose" data={post.body} converters={converters}/>}
          {related.length > 0 && <section className="article-links"><h2>相关文章</h2>{related.map(p=><Link href={'/blog/'+encodeURIComponent(p.slug)} key={p.id}>{p.title}</Link>)}</section>}
          {projects.length > 0 && <section className="article-links"><h2>关联项目</h2>{projects.map(p=><Link href={'/projects/'+encodeURIComponent(p.slug)} key={p.id}>{p.title}</Link>)}</section>}
          {(older || newer) && <nav className="article-neighbors" aria-label="相邻文章">
            {older && <Link href={'/blog/'+encodeURIComponent(older.slug)}><small>上一篇</small>{older.title}</Link>}
            {newer && <Link href={'/blog/'+encodeURIComponent(newer.slug)}><small>下一篇</small>{newer.title}</Link>}
          </nav>}
        </div>
      </div>
    </article>
  </main>
}

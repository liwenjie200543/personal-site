import { getSiteLanguage } from '@/lib/site-language'
import Link from 'next/link'
import { LinkJSXConverter, RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { localizeRichText } from '../../lib/localize-rich-text'
import { articleOutline } from '../../lib/blog-outline'
import { highlightCode } from '../../lib/blog-highlight'
import { formatDate } from '../../lib/content-format'
import { uploadedImage } from '../../lib/content-adapter'
import type { ArticleModel } from '../../lib/content-models'
import { readingMinutes } from '../../lib/reading-time'
import { Picture } from '../SiteContent'
import { CopyButton } from '../SiteControls'
import { SiteIcon } from '../SiteIcon'
import { ArticleOutline, ReadingTools } from './ArticleOutline'
import { PostPrint } from './PostPrint'
import { ReadingScrollRegion } from './ReadingScrollRegion'
import { ImageZoom } from './ImageZoom'
import { ImageViewer } from './ImageViewer'
import { MermaidDiagram } from './MermaidDiagram'
import './blog.css'

type NearbyPost = { id: number; slug: string; title: string }
interface Props {
  post:ArticleModel
  preview?:boolean
  older?:NearbyPost
  newer?:NearbyPost
}

async function CodeSample({code,language}:{code:string;language:string}) {
  const { t, en } = await getSiteLanguage()
  if (language.toLowerCase() === 'mermaid') return <MermaidDiagram source={code} en={en}/>
  const html = highlightCode(code,language)
  return <figure className="blog-code">
    <figcaption><span><SiteIcon name="code"/>{t(language || '代码')}</span><CopyButton en={en} text={code} label={t('复制代码')}/></figcaption>
    <ReadingScrollRegion as="pre" label={t('代码示例')}>{html !== null
      ? <code dangerouslySetInnerHTML={{__html:html}}/>
      : <code>{code}</code>}</ReadingScrollRegion>
  </figure>
}
export async function Article({post,preview,older,newer}: Props) {
  const { t, en, href } = await getSiteLanguage()
  const body = en && post.body ? localizeRichText(post.body, t, href) : post.body
  const cover = post.cover
  const date = post.publishedAt || post.createdAt
  const {headings, ids} = articleOutline(body?.root.children ?? [])
  const related = post.relatedPosts
  const projects = post.relatedProjects
  const minutes = readingMinutes(body)
  const postURL = href('/blog/'+encodeURIComponent(post.slug))
  const converters:JSXConvertersFunction = ({defaultConverters})=>({
    ...defaultConverters,
    ...LinkJSXConverter({internalDocToHref:({linkNode})=>{
      const doc=linkNode.fields.doc
      if (doc && typeof doc.value==='object' && doc.value && 'slug' in doc.value && typeof doc.value.slug==='string') {
        const paths:Record<string,string> = {posts:'/blog/',projects:'/projects/',categories:'/blog/category/',tags:'/blog/tag/'}
        if (paths[doc.relationTo]) return href(paths[doc.relationTo]+encodeURIComponent(doc.value.slug))
      }
      return href('/blog')
    }}),
    table:({node,nodesToJSX})=>(
      <ReadingScrollRegion as="div" className="lexical-table-container" label={t('文章表格')}>
        <table className="lexical-table"><tbody>{nodesToJSX({nodes:node.children})}</tbody></table>
      </ReadingScrollRegion>
    ),
    upload:({node})=>{
      const image = uploadedImage(node)
      return image && <ImageZoom src={image.url} alt={t(image.alt)} en={en}><Picture media={image} sizes="(max-width:800px) 90vw, 700px"/></ImageZoom>
    },
    heading:({node,nodesToJSX})=>{
      const Tag = (['h2','h3','h4','h5','h6'] as const).find(tag=>tag===node.tag) || 'h2'
      return <Tag id={ids.get(node)} tabIndex={-1}>{nodesToJSX({nodes:node.children})}</Tag>
    },
    blocks:{ Code:({node}: {node:{fields:{code?:string;language?:string}}})=><CodeSample code={String(node.fields.code ?? '')} language={String(node.fields.language ?? '')}/> },
  })
  return <main className="wrap blog-article" id="article-start" tabIndex={-1}>
    <article>
      <header className="article-heading">
        <div className="eyeline"><Link href={href('/blog')}><SiteIcon name="arrow"/>{t('博客')}</Link>
          {typeof post.category==='object' && post.category && <Link href={href('/blog/category/'+encodeURIComponent(post.category.slug))}>{t(post.category.name)}</Link>}
          {preview && <span>{en ? 'Admin preview' : '管理员预览'} · {post.status==='draft' ? (en ? 'Draft' : '草稿') : (en ? 'Published' : '已发布')}</span>}
        </div>
        <h1>{t(post.title || '无标题草稿')}</h1>
        <p className="article-deck">{t(post.summary)}</p>
        <div className="article-meta">
          <time dateTime={date}>{formatDate(date, en)}</time>
          <span className="reading-time"><SiteIcon name="book"/>{en ? minutes + ' min read' : '约 ' + minutes + ' 分钟阅读'}</span>
          {post.featured && <span className="article-featured"><span aria-hidden="true">✦</span>{t('精选')}</span>}
          {!preview && <CopyButton en={en} text={new URL(postURL,process.env.SITE_URL).href} label={t('复制分享链接')}/>}
        </div>
        {post.tags?.length ? <nav className="tags" aria-label={t('文章标签')}>{post.tags.map(tag=>typeof tag==='object' && <Link key={tag.id} href={href('/blog/tag/'+encodeURIComponent(tag.slug))}>#{t(tag.name)}</Link>)}</nav> : null}
        {!cover && !preview && headings.length > 0 && <div className="article-print"><PostPrint slug={post.slug}/></div>}
      </header>
      {cover && <ImageZoom src={cover.url} alt={t(cover.alt)} en={en}><Picture className="article-cover" media={cover} sizes="(max-width: 740px) calc(100vw - 36px), min(91vw, 960px)"/></ImageZoom>}
      <div className="article-spread">
        <ArticleOutline headings={headings} en={en}/>
        <div className="article-column">
          {body && <RichText className="blog-prose" data={body} converters={converters}/>}
          {body && <ReadingTools headings={headings} en={en}/>}
          {related.length > 0 && <section className="article-links"><h2>{t('相关文章')}</h2>{related.map(p=><Link href={href('/blog/'+encodeURIComponent(p.slug))} key={p.id}>{t(p.title)}</Link>)}</section>}
          {projects.length > 0 && <section className="article-links"><h2>{t('关联项目')}</h2>{projects.map(p=><Link href={href('/projects/'+encodeURIComponent(p.slug))} key={p.id}>{t(p.title)}</Link>)}</section>}
          {(older || newer) && <nav className="article-neighbors" aria-label={t('相邻文章')}>
            {older && <Link rel="prev" href={href('/blog/'+encodeURIComponent(older.slug))}><small><SiteIcon name="arrow"/>{t('上一篇')}</small>{t(older.title)}</Link>}
            {newer && <Link rel="next" href={href('/blog/'+encodeURIComponent(newer.slug))}><small>{t('下一篇')}<SiteIcon name="arrow"/></small>{t(newer.title)}</Link>}
          </nav>}
        </div>
      </div>
    </article>
    <ImageViewer en={en}/>
  </main>
}

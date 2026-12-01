import type { Friend, Media, Post, Profile, Project, SiteSetting } from '../payload-types'
import type { ArticleModel, FriendModel, ImageModel, PostCardModel, ProfileModel, ProjectCardModel, SettingsModel, TermModel } from './content-models'

export function imageModel(value: number | Media | null | undefined, origin = process.env.SITE_URL): ImageModel | null {
  if (!value || typeof value !== 'object' || !value.url || !origin) return null
  try {
    const source = new URL(value.url, origin)
    if (source.origin !== new URL(origin).origin || !source.pathname.startsWith('/api/media/file/')) return null
    return { id: value.id, url: source.pathname + source.search, alt: value.alt || '', width: value.width || 800, height: value.height || 600 }
  } catch { return null }
}

function termModel(value: number | { id: number; name: string; slug?: string } | null | undefined): TermModel | null {
  return value && typeof value === 'object' ? { id: value.id, name: value.name, slug: value.slug || '' } : null
}
type ProjectInput = Pick<Project, 'id' | 'title' | 'slug' | 'summary' | 'cover' | 'category' | 'featured' | 'stack' | 'status' | 'githubURL' | 'demoURL'>
export function projectCardModel(value: ProjectInput): ProjectCardModel {
  return { id: value.id, title: value.title, slug: value.slug, summary: value.summary,
    cover: imageModel(value.cover), category: termModel(value.category), featured: Boolean(value.featured),
    stack: [...new Set(value.stack || [])], status: value.status, githubURL: value.githubURL || null, demoURL: value.demoURL || null }
}
type PostInput = Pick<Post, 'id' | 'title' | 'slug' | 'summary' | 'cover' | 'category' | 'tags' | 'featured' | 'publishedAt' | 'createdAt'>
export function postCardModel(value: PostInput): PostCardModel {
  return { id: value.id, title: value.title, slug: value.slug, summary: value.summary,
    cover: imageModel(value.cover), category: termModel(value.category), featured: Boolean(value.featured),
    tags: (value.tags || []).map(termModel).filter((tag): tag is TermModel => tag !== null),
    publishedAt: value.publishedAt || null, createdAt: value.createdAt }
}
export function profileModel(value: Profile): ProfileModel {
  return { name: value.name, avatar: imageModel(value.avatar), role: value.role || '', tagline: value.tagline || '', bio: value.bio || '',
    education: value.education || '', directions: value.directions || [], skills: value.skills || [], focus: value.focus || '', interests: value.interests || '',
    resumeURL: value.resumeURL || null, githubURL: value.githubURL || null, linkedinURL: value.linkedinURL || null, email: value.email || null }
}
export function settingsModel(value: SiteSetting): SettingsModel {
  return { title: value.title, logo: imageModel(value.logo), footer: value.footer || '',
    navigation: (value.navigation || []).map(({ id, label, url }) => ({ id, label, url })) }
}
export function friendModel(value: Friend): FriendModel {
  return { id: value.id, name: value.name, url: value.url, summary: value.summary || '', logo: imageModel(value.logo) }
}
export function articleModel(value: Post): ArticleModel {
  return { ...postCardModel(value), body: value.body, status: value._status === 'published' ? 'published' : 'draft',
    relatedPosts: (value.relatedPosts || []).flatMap(post => typeof post === 'object' && post.id !== value.id && post._status === 'published'
      ? [{ id: post.id, title: post.title, slug: post.slug }] : []),
    relatedProjects: (value.relatedProjects || []).flatMap(project => typeof project === 'object'
      ? [{ id: project.id, title: project.title, slug: project.slug }] : []) }
}

export function uploadedImage(node: unknown): ImageModel | null {
  if (!node || typeof node !== 'object') return null
  const { relationTo, value } = node as { relationTo?: unknown; value?: unknown }
  if (relationTo !== 'media' || !value || typeof value !== 'object') return null
  return imageModel(value as Media)
}

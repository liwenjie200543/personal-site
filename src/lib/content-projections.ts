export const postCardFields = {
  title: true, slug: true, summary: true, cover: true, category: true, tags: true,
  publishedAt: true, createdAt: true, featured: true,
} as const

export const cardPopulate = {
  categories: { name: true },
  tags: { name: true, slug: true },
  media: { url: true, filename: true, alt: true, width: true, height: true },
} as const

// Article links and case study references never display the linked document's body.
// Media retains its full shape for Lexical upload nodes in the primary document.
export const detailPopulate = {
  posts: { title: true, slug: true, _status: true },
  projects: { title: true, slug: true },
} as const

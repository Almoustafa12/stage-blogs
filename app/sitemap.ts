import { getBlogPosts, getTags } from 'app/blog/utils'

// Op Vercel komt het adres van de site vanzelf uit VERCEL_PROJECT_PRODUCTION_URL.
export const baseUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:3000'

export default function sitemap() {
  const posts = getBlogPosts()
  const today = new Date().toISOString().split('T')[0]
  const tagPages = getTags(posts).map((tag) => `/tags/${tag.slug}`)
  const pages = ['', '/blog', '/over', ...tagPages].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: today,
  }))

  const blogs = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: post.metadata.publishedAt || today,
  }))

  return [...pages, ...blogs]
}

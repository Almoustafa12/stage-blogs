import { baseUrl } from 'app/sitemap'
import { getBlogPosts, type Post } from 'app/blog/utils'
import { SITE } from 'app/site'

function escapeXml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function rssItem({ slug, metadata }: Post) {
  const { title, summary, publishedAt } = metadata
  const date = publishedAt ? `<pubDate>${new Date(publishedAt).toUTCString()}</pubDate>` : ''

  return `<item>
          <title>${escapeXml(title)}</title>
          <link>${baseUrl}/blog/${slug}</link>
          <description>${escapeXml(summary)}</description>
          ${date}
        </item>`
}

export function GET() {
  // Op de site staat week 1 vooraan, in de feed de nieuwste week.
  const itemsXml = getBlogPosts().reverse().map(rssItem).join('\n')
  const rssFeed = `<?xml version="1.0" encoding="UTF-8" ?>
  <rss version="2.0">
    <channel>
        <title>${escapeXml(SITE.name)}</title>
        <link>${baseUrl}</link>
        <description>${escapeXml(SITE.description)}</description>
        ${itemsXml}
    </channel>
  </rss>`

  return new Response(rssFeed, {
    headers: {
      'Content-Type': 'text/xml',
    },
  })
}

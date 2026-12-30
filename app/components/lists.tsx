import { SITE } from 'app/site'
import { formatDate, slugify, weekStyle, type Post, type Tag } from 'app/blog/utils'

// De balk bovenaan de kiosk en de andere pagina's: wie ik ben en een link naar "Over mij".
export function TopBar({ home = false }: { home?: boolean }) {
  return (
    <p className="mh-bar">
      {home ? (
        <span>{SITE.firstName}</span>
      ) : (
        <a className="mh-link" href="/">
          ← Alle blogs
        </a>
      )}
      <span className="mh-right">
        <span className="mh-place">
          {SITE.company}, {SITE.place}
        </span>
        <a className="mh-link" href="/over">
          Over mij
        </a>
      </span>
    </p>
  )
}

type TagRowProps = {
  tags: Tag[]
  active?: string
  all?: boolean
}

export function TagRow({ tags, active, all = true }: TagRowProps) {
  if (!tags.length) return null
  return (
    <ul className="tags" aria-label="Onderwerpen">
      {all && (
        <li>
          <a className="tag" href="/#inhoud" aria-current={active ? undefined : 'page'}>
            Alle
          </a>
        </li>
      )}
      {tags.map((tag) => (
        <li key={tag.slug}>
          <a className="tag" href={`/tags/${tag.slug}`} aria-current={tag.slug === active ? 'page' : undefined}>
            {tag.name}
            {tag.count > 0 && <span className="tag-n">{tag.count}</span>}
          </a>
        </li>
      ))}
    </ul>
  )
}

// De tags van één blog (zonder aantallen).
export function PostTags({ post }: { post: Post }) {
  const tags = post.metadata.tags.map((name) => ({ name, slug: slugify(name), count: 0 }))
  return <TagRow tags={tags} all={false} />
}

export function TocList({ posts }: { posts: Post[] }) {
  return (
    <ol className="toc-list">
      {posts.map(({ slug, metadata }) => (
        <li key={slug} style={weekStyle(metadata.week)}>
          <a className="toc-a" href={`/blog/${slug}`} data-slug={slug}>
            <span className="toc-n" aria-hidden="true">
              {metadata.week}
            </span>
            <span className="toc-main">
              <span className="toc-meta">
                {metadata.publishedAt && <span>{formatDate(metadata.publishedAt)}</span>}
                <span>{metadata.readingMinutes} min lezen</span>
                {metadata.tags.length > 0 && <span className="toc-tags">{metadata.tags.join(' · ')}</span>}
              </span>
              <span className="toc-title">{metadata.title}</span>
              <span className="toc-ex">{metadata.excerpt}</span>
            </span>
          </a>
        </li>
      ))}
    </ol>
  )
}

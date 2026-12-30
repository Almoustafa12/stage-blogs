import { notFound } from 'next/navigation'
import { Feature } from 'app/components/feature'
import { getBlogPosts } from 'app/blog/utils'
import { baseUrl } from 'app/sitemap'
import { SITE } from 'app/site'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return getBlogPosts().map((post) => ({ slug: post.slug }))
}

function ogImageFor(week: number, title: string) {
  return `${baseUrl}/og?week=${week}&title=${encodeURIComponent(title)}`
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const post = getBlogPosts().find((post) => post.slug === slug)
  if (!post) {
    return
  }

  const { title, week, publishedAt: publishedTime, summary: description, image } = post.metadata
  const ogImage = image || ogImageFor(week, title)

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime,
      url: `${baseUrl}/blog/${post.slug}`,
      images: [{ url: ogImage }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  }
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  const posts = getBlogPosts()
  const index = posts.findIndex((post) => post.slug === slug)
  if (index < 0) {
    notFound()
  }
  const post = posts[index]
  const { title, week, publishedAt, summary } = post.metadata

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: title,
            datePublished: publishedAt,
            dateModified: publishedAt,
            description: summary,
            image: ogImageFor(week, title),
            url: `${baseUrl}/blog/${post.slug}`,
            author: { '@type': 'Person', name: SITE.author },
          }),
        }}
      />
      <Feature post={post} prev={posts[index - 1]} next={posts[index + 1]} />
    </>
  )
}

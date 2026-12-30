import { parseFrontmatter, parseTags, unescapeText } from 'lib/post-text'
import { weekTitle } from 'app/site'
import fs from 'fs'
import path from 'path'
import type { CSSProperties } from 'react'

type Metadata = {
  title: string
  week: number
  publishedAt?: string
  summary: string
  excerpt: string
  readingMinutes: number
  image?: string
  tags: string[]
}

export type Post = {
  metadata: Metadata
  slug: string
  content: string
  // eerste alinea (komt groot onder de titel) en de rest van de tekst
  lead: string
  body: string
  // de tussenkopjes (## ...), voor "In dit artikel"
  headings: { id: string; text: string }[]
}

// Elke week (elk nummer) krijgt een eigen kleur. Na week 8 begint de reeks opnieuw.
// bg = cover, ink = tekst op de cover, light/dark = accentkleur op een lichte/donkere pagina.
const PALETTE = [
  { name: 'apotheekgroen', bg: '#0B5D3F', ink: '#EEF7F1', light: '#0B6B47', dark: '#72D3A3' },
  { name: 'kobalt', bg: '#1D3CA6', ink: '#EEF1FF', light: '#1D3CA6', dark: '#A3B4FF' },
  { name: 'oker', bg: '#C98A12', ink: '#1E1503', light: '#9A6408', dark: '#F0BC4F' },
  { name: 'kers', bg: '#9C1C3A', ink: '#FFF0F3', light: '#9C1C3A', dark: '#FF97AE' },
  { name: 'pruim', bg: '#5E2B6E', ink: '#F8EEFB', light: '#6E3381', dark: '#DCA8EC' },
  { name: 'munt', bg: '#B9D9C7', ink: '#0D3324', light: '#1F7A55', dark: '#A3DFC0' },
  { name: 'olijf', bg: '#4F5D16', ink: '#F3F6E4', light: '#55641A', dark: '#C6D47E' },
  { name: 'inkt', bg: '#23264F', ink: '#ECEEFF', light: '#2E3370', dark: '#AEB3F2' },
]

export function weekColor(week: number) {
  const index = (Math.max(week, 1) - 1) % PALETTE.length
  return PALETTE[index]
}

// CSS-variabelen voor alles wat de kleur van een week gebruikt.
export function weekStyle(week: number): CSSProperties {
  const color = weekColor(week)
  return {
    '--c': color.bg,
    '--c-ink': color.ink,
    '--c-light': color.light,
    '--c-dark': color.dark,
  } as CSSProperties
}

// 1 -> "01"
export function pad2(n: number) {
  return String(n).padStart(2, '0')
}

export type Tag = { name: string; slug: string; count: number }

export { parseTags }

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' en ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Gewone tekst zonder opmaaktekens, per alinea.
function plainParagraphs(content: string) {
  return content
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^([-*>#<]|\d+\.\s)/.test(block))
    .map((block) => {
      const plain = block.replace(/(?<!\\)[*_`]/g, '')
      return unescapeText(plain).replace(/\s+/g, ' ').trim()
    })
}

// Korte samenvatting uit de eerste alinea, voor zoekmachines en RSS.
function summaryFrom(paragraphs: string[]) {
  const text = paragraphs[0] || ''
  return text.length > 160 ? text.slice(0, 157).replace(/\s+\S*$/, '') + '…' : text
}

// Wat langere inleiding voor de inhoudstafel: hele zinnen, tot ongeveer 100 tekens.
function excerptFrom(paragraphs: string[]) {
  const sentences = paragraphs.join(' ').match(/[^.!?]+[.!?]+/g) || []
  let excerpt = ''
  for (const sentence of sentences) {
    const next = (excerpt + ' ' + sentence.trim()).trim()
    if (excerpt && next.length > 220) break
    excerpt = next
    if (excerpt.length >= 100) break
  }
  return excerpt
}

function readingMinutesOf(content: string) {
  const words = content
    .replace(/<[^>]+>/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

// De eerste gewone alinea wordt de inleiding (groot onder de titel).
function splitLead(content: string) {
  const blocks = content.split(/\n\s*\n/)
  const first = (blocks[0] || '').trim()
  if (first && !/^([-*>#<|]|\d+\.\s)/.test(first)) {
    return { lead: first, body: blocks.slice(1).join('\n\n').trim() }
  }
  return { lead: '', body: content }
}

function headingsOf(content: string) {
  return Array.from(content.matchAll(/^##\s+(.+)$/gm)).map((m) => {
    const text = m[1].replace(/[*_`]/g, '').trim()
    return { id: slugify(text), text }
  })
}

function getMDXFiles(dir: string) {
  return fs.readdirSync(dir).filter((file) => path.extname(file) === '.mdx')
}

function readPost(dir: string, file: string): Post {
  const raw = fs.readFileSync(path.join(dir, file), 'utf-8')
  const { metadata, content } = parseFrontmatter(raw)
  const slug = path.basename(file, path.extname(file))
  const fileWeek = slug.match(/\d+/)?.[0] || '0'
  const week = parseInt(metadata.week || fileWeek, 10)
  const paragraphs = plainParagraphs(content)

  return {
    slug,
    content,
    ...splitLead(content),
    headings: headingsOf(content),
    metadata: {
      title: metadata.title || weekTitle(week),
      week,
      publishedAt: metadata.publishedAt || undefined,
      summary: metadata.summary || summaryFrom(paragraphs),
      excerpt: metadata.summary || excerptFrom(paragraphs),
      readingMinutes: readingMinutesOf(content),
      image: metadata.image || undefined,
      tags: parseTags(metadata.tags),
    },
  }
}

// Alle blogs, in volgorde: week 1 eerst.
export function getBlogPosts(): Post[] {
  const dir = path.join(process.cwd(), 'app', 'blog', 'posts')
  return getMDXFiles(dir)
    .map((file) => readPost(dir, file))
    .sort((a, b) => a.metadata.week - b.metadata.week || a.slug.localeCompare(b.slug))
}

// Alle tags met hoeveel blogs ze hebben: de meest gebruikte eerst.
export function getTags(posts = getBlogPosts()): Tag[] {
  const tags = new Map<string, Tag>()
  for (const post of posts) {
    for (const name of post.metadata.tags) {
      const slug = slugify(name)
      const tag = tags.get(slug) || { name, slug, count: 0 }
      tag.count++
      tags.set(slug, tag)
    }
  }
  return Array.from(tags.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'nl'))
}

export function postsWithTag(slug: string, posts = getBlogPosts()) {
  return posts.filter((post) => post.metadata.tags.some((tag) => slugify(tag) === slug))
}

export function formatDate(date: string) {
  if (!date.includes('T')) {
    date = `${date}T00:00:00`
  }
  return new Date(date).toLocaleDateString('nl-BE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// "Week 2 · 9 oktober 2026 · 2 min lezen"
export function metaLine(post: Post, withWeek = true) {
  const parts = withWeek ? [`Week ${post.metadata.week}`] : []
  if (post.metadata.publishedAt) parts.push(formatDate(post.metadata.publishedAt))
  parts.push(`${post.metadata.readingMinutes} min lezen`)
  return parts.join(' · ')
}

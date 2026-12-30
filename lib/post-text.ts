// Boven de tekst van een blog kunnen tussen twee regels met --- gegevens staan.
export function parseFrontmatter(raw: string) {
  const match = /^---\s*([\s\S]*?)\s*---/.exec(raw)
  const metadata: Record<string, string> = {}
  if (!match) return { metadata, content: raw.trim() }

  for (const line of match[1].trim().split('\n')) {
    const [key, ...parts] = line.split(': ')
    if (!key.trim()) continue
    // Een titel kan zelf ook een dubbele punt bevatten.
    metadata[key.trim()] = parts.join(': ').trim().replace(/^['"](.*)['"]$/, '$1')
  }

  return { metadata, content: raw.slice(match[0].length).trim() }
}

// Bij dubbele tags blijft de schrijfwijze van de eerste tag staan.
export function parseTags(value = '') {
  const tags = new Map<string, string>()
  for (const part of value.split(',')) {
    const name = part.trim()
    const key = name.toLowerCase()
    if (name && !tags.has(key)) tags.set(key, name)
  }
  return Array.from(tags.values())
}

export function unescapeText(text: string) {
  return text.replace(/\\([!-/:-@[-`{-~])|&#(\d+);/g, (_, char, code) => char ?? String.fromCharCode(Number(code)))
}

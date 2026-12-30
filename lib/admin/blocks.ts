// De voorbeeldweergave en het opgeslagen artikel gebruiken dezelfde alinea's en lijsten.
type Block = { kind: 'p' | 'ul'; lines: string[] }

export function textBlocks(text: string) {
  const blocks: Block[] = []
  let list: string[] = []

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim()
    const item = line.match(/^[-•*]\s+(.+)$/)
    if (item) {
      if (list.length === 0) blocks.push({ kind: 'ul', lines: list })
      list.push(item[1])
    } else {
      list = []
      if (line) blocks.push({ kind: 'p', lines: [line] })
    }
  }

  return blocks
}

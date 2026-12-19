import { marked, type Token, type Tokens } from "marked"
import { decodeHTML } from "entities"

const sentences = new Intl.Segmenter("en", { granularity: "sentence" })
const MAX_CODE_LINES = 60

export type FragmentTier = 0 | 1 | 2
export type ConversationFragment = { text: string; tier: FragmentTier }

export function extract(markdown: string): string[] {
  return blocks(marked.lexer(markdown)).filter((text) => text.trim())
}

// Single-pass structured extraction for conversation autocomplete: keeps prose and full code blocks,
// while also surfacing atomic inline codespans (tier 0) and non-trivial code lines / table cells (tier 1).
export function extractConversation(markdown: string): ConversationFragment[] {
  const best = new Map<string, ConversationFragment>()
  const push = (text: string, tier: FragmentTier) => {
    if (!text.trim()) return
    const existing = best.get(text)
    if (existing && existing.tier <= tier) return
    best.set(text, { text, tier })
  }
  const pushAtom = (raw: string, tier: FragmentTier) => {
    const text = raw.trim()
    if (!text) return
    const han = (text.match(/\p{Script=Han}/gu)?.length ?? 0) >= 2
    if (!han && text.length < 3) return
    if (/^[{}()[\];,.:=+\-*/<>!?]+$/.test(text)) return
    push(text, tier)
  }
  const visit = (tokens: Token[]) => {
    tokens.forEach((token) => {
      if (token.type === "code") {
        const code = token as Tokens.Code
        const lines = code.text.split(/\r?\n/)
        // Keep tiny 1-3 line code snippets cohesive; split longer blocks (which fold in the 3-row preview) into single lines.
        if (lines.length >= 4) {
          lines
            .map((line) => line.trim())
            .filter((line) => line.length >= 4 && !/^[{}()[\];,]+$/.test(line))
            .slice(0, MAX_CODE_LINES)
            .forEach((line) => pushAtom(line, 1))
        }
        push(code.text, 2)
        return
      }
      if (token.type === "html") return push((token as Tokens.HTML).text, 2)
      if (token.type === "blockquote") return visit((token as Tokens.Blockquote).tokens)
      if (token.type === "list") return (token as Tokens.List).items.forEach((item) => visit(item.tokens))
      if (token.type === "table") {
        const table = token as Tokens.Table
        ;[...table.header, ...table.rows.flat()].forEach((cell) => {
          const atoms: string[] = []
          prose(cell.tokens, true, atoms).forEach((text) => push(text, 1))
          atoms.forEach((atom) => pushAtom(atom, 0))
        })
        return
      }
      if (token.type === "heading") {
        const atoms: string[] = []
        prose((token as Tokens.Heading).tokens, false, atoms).forEach((text) => push(text, 2))
        atoms.forEach((atom) => pushAtom(atom, 0))
        return
      }
      if (token.type === "paragraph" || token.type === "text") {
        const atoms: string[] = []
        prose(token.tokens ?? marked.Lexer.lexInline(token.text), true, atoms).forEach((text) => push(text, 2))
        atoms.forEach((atom) => pushAtom(atom, 0))
      }
    })
  }
  visit(marked.lexer(markdown))
  return [...best.values()]
}

function blocks(tokens: Token[]): string[] {
  return tokens.flatMap((token): string[] => {
    if (token.type === "code" || token.type === "html") return [token.text]
    if (token.type === "blockquote") return blocks((token as Tokens.Blockquote).tokens)
    if (token.type === "list") return (token as Tokens.List).items.flatMap((item) => blocks(item.tokens))
    if (token.type === "table") {
      const table = token as Tokens.Table
      return [
        ...table.header.flatMap((cell) => prose(cell.tokens)),
        ...table.rows.flatMap((row) => row.flatMap((cell) => prose(cell.tokens))),
      ]
    }
    if (token.type === "heading") return prose((token as Tokens.Heading).tokens, false)
    if (token.type === "paragraph" || token.type === "text")
      return prose(token.tokens ?? marked.Lexer.lexInline(token.text))
    return []
  })
}

function inline(tokens: Token[], atoms?: string[]): { text: string; protected: boolean; break?: boolean }[] {
  return tokens.flatMap((token) => {
    if (token.type === "br") return [{ text: "", protected: false, break: true }]
    if (token.type === "codespan") {
      atoms?.push(token.text)
      return [{ text: token.text, protected: true }]
    }
    if (token.type === "html" || token.type === "escape") return [{ text: token.text, protected: true }]
    if ("tokens" in token && token.tokens) return inline(token.tokens, atoms)
    if (token.type === "text") return [{ text: decodeHTML(token.text).replace(/\s+/g, " "), protected: false }]
    return []
  })
}

function prose(tokens: Token[], split = true, atoms?: string[]): string[] {
  const lines: { text: string; protected: [number, number][] }[] = [{ text: "", protected: [] }]
  inline(tokens, atoms).forEach((part) => {
    if (part.break) return void lines.push({ text: "", protected: [] })
    const line = lines.at(-1)!
    // Collapse prose whitespace across token boundaries, but never rewrite code or HTML.
    const text = !part.protected && /\s$/.test(line.text) ? part.text.replace(/^\s+/, "") : part.text
    if (part.protected) line.protected.push([line.text.length, line.text.length + text.length])
    line.text += text
  })
  return lines.flatMap((line) => {
    if (!split) return [line.text.trim()]
    const protectedRanges = [
      ...line.protected,
      ...Array.from(line.text.matchAll(/(?:https?:\/\/|www\.)\S+|\d+(?:[.,]\d+)+/g), (match): [number, number] => [
        match.index,
        match.index + match[0].length,
      ]),
    ]
    const result: string[] = []
    let start = 0
    Array.from(sentences.segment(line.text)).forEach((segment) => {
      const end = segment.index + segment.segment.length
      const boundary = line.text.slice(0, end).trimEnd().length
      if (
        end < line.text.length &&
        (protectedRanges.some(([from, to]) => boundary > from && boundary < to) ||
          /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|e\.g|i\.e|vs|etc)|\b[A-Z])\.$/i.test(line.text.slice(start, boundary)))
      )
        return
      result.push(line.text.slice(start, end).trim())
      start = end
    })
    return result
  })
}

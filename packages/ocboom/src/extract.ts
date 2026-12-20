import { marked, type Token, type Tokens } from "marked"
import { decodeHTML } from "entities"

const sentences = new Intl.Segmenter("en", { granularity: "sentence" })
const MAX_CODE_LINES = 60
const MIN_SPLIT_CODE_LINES = 4
const MIN_CODE_LINE_LENGTH = 4
const MIN_ATOM_LENGTH = 3
const MIN_HAN_ATOM_CHARS = 2
const HAN_CHAR_GLOBAL = /\p{Script=Han}/gu
const PUNCTUATION_ONLY = /^[{}()[\];,.:=+\-*/<>!?]+$/
const BRACKET_ONLY = /^[{}()[\];,]+$/
const PROTECTED_SPAN = /(?:https?:\/\/|www\.)\S+|\d+(?:[.,]\d+)+/g
const ABBREVIATION_END = /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|e\.g|i\.e|vs|etc)|\b[A-Z])\.$/i

export type FragmentTier = 0 | 1 | 2
export type ConversationFragment = { text: string; tier: FragmentTier }

type MarkdownBlock =
  | { kind: "code"; text: string }
  | { kind: "html"; text: string }
  | { kind: "prose"; tokens: Token[]; split: boolean; tier: FragmentTier }

export function extract(markdown: string): string[] {
  const result: string[] = []
  visitBlocks(marked.lexer(markdown), (block) => {
    if (block.kind === "code" || block.kind === "html") {
      if (block.text.trim()) result.push(block.text)
      return
    }
    prose(block.tokens, block.split).forEach((text) => {
      if (text.trim()) result.push(text)
    })
  })
  return result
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
    const hasEnoughHan = (text.match(HAN_CHAR_GLOBAL)?.length ?? 0) >= MIN_HAN_ATOM_CHARS
    if (!hasEnoughHan && text.length < MIN_ATOM_LENGTH) return
    if (PUNCTUATION_ONLY.test(text)) return
    push(text, tier)
  }
  visitBlocks(marked.lexer(markdown), (block) => {
    if (block.kind === "code") {
      const lines = block.text.split(/\r?\n/)
      // Keep tiny 1-3 line code snippets cohesive; split longer blocks (which fold in the 3-row preview) into single lines.
      if (lines.length >= MIN_SPLIT_CODE_LINES)
        lines
          .map((line) => line.trim())
          .filter((line) => line.length >= MIN_CODE_LINE_LENGTH && !BRACKET_ONLY.test(line))
          .slice(0, MAX_CODE_LINES)
          .forEach((line) => pushAtom(line, 1))
      push(block.text, 2)
      return
    }
    if (block.kind === "html") return push(block.text, 2)
    const atoms: string[] = []
    prose(block.tokens, block.split, atoms).forEach((text) => push(text, block.tier))
    atoms.forEach((atom) => pushAtom(atom, 0))
  })
  return [...best.values()]
}

function visitBlocks(tokens: Token[], emit: (block: MarkdownBlock) => void) {
  tokens.forEach((token) => {
    if (token.type === "code") return emit({ kind: "code", text: (token as Tokens.Code).text })
    if (token.type === "html") return emit({ kind: "html", text: (token as Tokens.HTML).text })
    if (token.type === "blockquote") return visitBlocks((token as Tokens.Blockquote).tokens, emit)
    if (token.type === "list") return (token as Tokens.List).items.forEach((item) => visitBlocks(item.tokens, emit))
    if (token.type === "table") {
      const table = token as Tokens.Table
      ;[...table.header, ...table.rows.flat()].forEach((cell) =>
        emit({ kind: "prose", tokens: cell.tokens, split: true, tier: 1 }),
      )
      return
    }
    if (token.type === "heading")
      return emit({ kind: "prose", tokens: (token as Tokens.Heading).tokens, split: false, tier: 2 })
    if (token.type === "paragraph" || token.type === "text")
      emit({ kind: "prose", tokens: token.tokens ?? marked.Lexer.lexInline(token.text), split: true, tier: 2 })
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
  return lines.flatMap((line) => (split ? splitSentences(line) : [line.text.trim()]))
}

function splitSentences(line: { text: string; protected: [number, number][] }) {
  const protectedRanges = [
    ...line.protected,
    ...Array.from(line.text.matchAll(PROTECTED_SPAN), (match): [number, number] => [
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
        ABBREVIATION_END.test(line.text.slice(start, boundary)))
    )
      return
    result.push(line.text.slice(start, end).trim())
    start = end
  })
  return result
}

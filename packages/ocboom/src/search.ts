import fuzzysort from "fuzzysort"
import type { TextEdit } from "./composer"
import type { SavedPrompt } from "./library"
import { extract } from "./extract"

export type Entry = {
  id: string
  text: string
  saved: boolean
  time: number
  tier?: number
}
export type Query = {
  text: string
  start: number
  end: number
}
export type Hit = { start: number; end: number }
export type Match = {
  entry: Entry
  hits: Hit[]
  kind: number
  coverage: number
  position: number
  score: number
}
export type Completion = Match & {
  edit: TextEdit
  query: string
}

const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" })
const MATCH_KIND_EXACT = 0
const MATCH_KIND_FUZZY = 1
const POSITION_START = 0
const POSITION_BOUNDARY = 1
const POSITION_MID_WORD = 2
const MIN_FUZZY_SCORE = 0.25
const DEFAULT_TIER = 2
const HAN_SUFFIX_MIN = 3
const HAN_SUFFIX_MAX = 8
const MIN_AUTO_HAN_CHARS = 2
const MIN_AUTO_PATH_LENGTH = 4
const WORD_END = /[\p{L}\p{M}\p{N}_-]+$/u
const WORD_START = /^[\p{L}\p{M}\p{N}_-]+/u
const TOKEN_END = /[^\s"'`()[\]{}<>,;，。、！？；（）【】《》]+$/
const TOKEN_START = /^[^\s"'`()[\]{}<>,;，。、！？；（）【】《》]+/
const HAN_END = /\p{Script=Han}+$/u
const HAN_CHAR_END = /\p{Script=Han}$/u
const HAN_CHAR_GLOBAL = /\p{Script=Han}/gu
const WORD_CHAR_END = /[\p{L}\p{M}\p{N}_]$/u

export function prepare(entries: readonly Entry[], saved: readonly SavedPrompt[] = []) {
  return [
    ...entries,
    ...saved.map(
      (prompt): Entry => ({
        id: `saved:${prompt.id}`,
        text: prompt.text,
        saved: true,
        time: prompt.updatedAt,
      }),
    ),
  ].map((entry) => {
    const readable = entry.saved ? extract(entry.text).join(" ") || entry.text : entry.text
    const normalized = normalize(readable)
    return { entry, readable, ...normalized, fuzzy: fuzzysort.prepare(normalized.text) }
  })
}

export function rank(items: ReturnType<typeof prepare>, query: string, fuzzy = true): Match[] {
  const text = normalize(query).text.trim()
  return items
    .flatMap((item): Match[] => {
      const exact = bestOffset(item, text)
      const found = !exact && fuzzy ? fuzzysort.single(text, item.fuzzy) : undefined
      if (!exact && (!found || found.score < MIN_FUZZY_SCORE)) return []
      const indexes = exact ? Array.from({ length: text.length }, (_, i) => exact.offset + i) : found!.indexes
      const hits = mergeHits(item.map, indexes)
      return [
        {
          entry: item.entry,
          hits,
          kind: exact ? MATCH_KIND_EXACT : MATCH_KIND_FUZZY,
          coverage: text.length,
          position: exact ? exact.position : boundaryPosition(item.readable, hits[0]?.start ?? 0),
          score: exact ? 1 : found!.score,
        },
      ]
    })
    .sort(compare)
}

export function complete(
  items: ReturnType<typeof prepare>,
  snapshot: { text: string; cursor: number },
  fuzzy = false,
): Completion[] {
  const results = queries(snapshot.text, snapshot.cursor)
    .flatMap((query) =>
      rank(items, query.text, fuzzy).map(
        (match): Completion => ({
          ...match,
          query: query.text,
          edit: {
            start: query.start,
            end: query.end,
            text: match.entry.saved ? match.entry.text : match.entry.text.slice(match.hits[0]?.start ?? 0),
          },
        }),
      ),
    )
    .sort(compareCompletion)
  const entries = new Set<string>()
  const drafts = new Map<string, Completion>()
  results.forEach((result) => {
    if (entries.has(result.entry.id)) return
    const draft = snapshot.text.slice(0, result.edit.start) + result.edit.text + snapshot.text.slice(result.edit.end)
    if (draft === snapshot.text) return
    entries.add(result.entry.id)
    const previous = drafts.get(draft)
    if (!previous || (result.entry.saved && !previous.entry.saved)) drafts.set(draft, result)
  })
  return [...drafts.values()]
}

export function queries(text: string, cursor: number): Query[] {
  const start = text.lastIndexOf("\n", cursor - 1) + 1
  const line = text.slice(start, cursor)
  if (!line.trim()) return [{ text: "", start: cursor, end: cursor }]
  const after = text.slice(cursor)
  const word = line.match(WORD_END)?.[0] ?? ""
  const tailWord = after.match(WORD_START)?.[0] ?? ""
  const token = line.match(TOKEN_END)?.[0] ?? ""
  const tailToken = after.match(TOKEN_START)?.[0] ?? ""
  const list: Query[] = []
  const seen = new Set<string>()
  const add = (query: Query) => {
    if (!query.text) return
    const key = `${query.start}:${query.end}:${query.text}`
    if (seen.has(key)) return
    seen.add(key)
    list.push(query)
  }
  if (token) add({ text: token, start: cursor - token.length, end: cursor + tailToken.length })
  // Only split a sub-word out of a compound token (e.g. `src/pay`) when the sub-word itself is meaningful;
  // avoids unleashing 1-2 char noise hits (`ch`, `8`) for `src/payments/ch` or `charge.ts:8`.
  if (word && word !== token && isAutoQuery(word))
    add({ text: word, start: cursor - word.length, end: cursor + tailWord.length })
  // Mid-sentence Chinese has no spaces; 3..8 char trailing suffixes recover domain terms without 2-char chatter spam.
  const hanChars = Array.from(line.match(HAN_END)?.[0] ?? "")
  if (hanChars.length > HAN_SUFFIX_MIN) {
    const maxLen = Math.min(HAN_SUFFIX_MAX, hanChars.length - 1)
    Array.from({ length: maxLen - HAN_SUFFIX_MIN + 1 }, (_, index) => maxLen - index).forEach((count) => {
      const suffix = hanChars.slice(-count).join("")
      add({ text: suffix, start: cursor - suffix.length, end: cursor + tailWord.length })
    })
  }
  const twoWords = line.match(/\S+\s+\S+$/)?.[0] ?? ""
  if (twoWords) add({ text: twoWords, start: cursor - twoWords.length, end: cursor + tailToken.length })
  const trimmed = line.trimStart()
  if (trimmed) add({ text: trimmed, start: start + line.length - trimmed.length, end: cursor + tailToken.length })
  return list
}

export function automatic(query: Query[]) {
  return query.some((item) => isAutoQuery(item.text))
}

export function displayHits(item: Completion): Hit[] {
  if (!item.entry.saved) {
    const start = item.hits[0]?.start ?? 0
    return item.hits.map((hit) => ({ start: hit.start - start, end: hit.end - start }))
  }
  const query = normalize(item.query).text.trim()
  if (!query) return []
  const original = normalize(item.edit.text)
  const start = original.text.indexOf(query)
  if (start < 0) return []
  return [{ start: original.map[start].start, end: original.map[start + query.length - 1].end }]
}

function isAutoQuery(text: string) {
  if (!text || /\s$/.test(text)) return false
  if ((text.match(HAN_CHAR_GLOBAL)?.length ?? 0) >= MIN_AUTO_HAN_CHARS) return true
  if (/[a-zA-Z]{3}/.test(text)) return true
  return /[/.:@]/.test(text) && text.length >= MIN_AUTO_PATH_LENGTH && /[a-zA-Z0-9]/.test(text)
}

function boundaryPosition(readable: string, first: number) {
  if (first === 0) return POSITION_START
  const before = readable.slice(0, first)
  // CJK text has no spaces between words; Han-to-Han transitions are normal phrase boundaries, not mid-word cuts.
  if (HAN_CHAR_END.test(before)) return POSITION_BOUNDARY
  return WORD_CHAR_END.test(before) ? POSITION_MID_WORD : POSITION_BOUNDARY
}

function bestOffset(item: { text: string; readable: string; map: Hit[] }, query: string) {
  let offset = item.text.indexOf(query)
  if (offset < 0) return
  let best = { offset, position: boundaryPosition(item.readable, item.map[offset]?.start ?? 0) }
  if (!query || best.position === POSITION_START) return best
  while ((offset = item.text.indexOf(query, offset + 1)) >= 0) {
    const position = boundaryPosition(item.readable, item.map[offset]?.start ?? 0)
    if (position < best.position) {
      best = { offset, position }
      if (position === POSITION_START) break
    }
  }
  return best
}

function mergeHits(map: readonly Hit[], indexes: readonly number[]) {
  const hits: Hit[] = []
  indexes.forEach((index) => {
    const span = map[index]
    const previous = hits.at(-1)
    if (previous && span.start <= previous.end) {
      previous.end = Math.max(previous.end, span.end)
      return
    }
    hits.push({ ...span })
  })
  return hits
}

function compare(a: Match, b: Match) {
  return (
    a.kind - b.kind ||
    b.coverage - a.coverage ||
    a.position - b.position ||
    b.score - a.score ||
    Number(b.entry.saved) - Number(a.entry.saved) ||
    b.entry.time - a.entry.time ||
    (a.entry.tier ?? DEFAULT_TIER) - (b.entry.tier ?? DEFAULT_TIER) ||
    a.entry.id.localeCompare(b.entry.id)
  )
}

function compareCompletion(a: Completion, b: Completion) {
  return compare(a, b) || a.edit.text.length - b.edit.text.length
}

function normalize(value: string) {
  const map: Hit[] = []
  let text = ""
  const append = (char: string, start: number, end: number) => {
    if (char === " " && text.endsWith(" ")) {
      map.at(-1)!.end = end
      return
    }
    text += char
    map.push({ start, end })
  }
  Array.from(graphemes.segment(value)).forEach((part) => {
    const normalized = part.segment.normalize("NFKC").toLowerCase().replace(/\s+/g, " ")
    const end = part.index + part.segment.length
    if (normalized.length === 1) return append(normalized, part.index, end)
    // Align map entries 1:1 with UTF-16 code units in `text` (astral chars like `𠮷` occupy 2 units).
    Array.from({ length: normalized.length }, (_, index) => append(normalized[index], part.index, end))
  })
  return { text, map }
}

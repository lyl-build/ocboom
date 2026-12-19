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
    const readable = entry.saved ? extract(entry.text).join(" ") : entry.text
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
      if (!exact && (!found || found.score < 0.25)) return []
      const indexes = exact ? Array.from({ length: text.length }, (_, i) => exact.offset + i) : found!.indexes
      const hits: Hit[] = []
      indexes.forEach((index) => {
        const span = item.map[index]
        const previous = hits.at(-1)
        if (previous && span.start <= previous.end) {
          previous.end = Math.max(previous.end, span.end)
          return
        }
        hits.push({ ...span })
      })
      const first = hits[0]?.start ?? 0
      return [
        {
          entry: item.entry,
          hits,
          kind: exact ? 0 : 1,
          coverage: text.length,
          position: exact ? exact.position : boundaryPosition(item.readable, first),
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
  const word = line.match(/[\p{L}\p{M}\p{N}_-]+$/u)?.[0] ?? ""
  const tailWord = text.slice(cursor).match(/^[\p{L}\p{M}\p{N}_-]+/u)?.[0] ?? ""
  const token = line.match(/[^\s"'`()[\]{}<>,;，。、！？；（）【】《》]+$/)?.[0] ?? ""
  const tailToken = text.slice(cursor).match(/^[^\s"'`()[\]{}<>,;，。、！？；（）【】《》]+/)?.[0] ?? ""
  if (!line.trim()) return [{ text: "", start: cursor, end: cursor }]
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
  const hanRun = line.match(/\p{Script=Han}+$/u)?.[0] ?? ""
  // Mid-sentence Chinese has no spaces; 3..8 char trailing suffixes recover domain terms without 2-char chatter spam.
  if (hanRun.length >= 4) {
    const maxLen = Math.min(8, hanRun.length - 1)
    Array.from({ length: maxLen - 2 }, (_, index) => maxLen - index).forEach((length) =>
      add({ text: hanRun.slice(-length), start: cursor - length, end: cursor + tailWord.length }),
    )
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

function isAutoQuery(text: string) {
  if (!text || /\s$/.test(text)) return false
  if ((text.match(/\p{Script=Han}/gu)?.length ?? 0) >= 2) return true
  if (/[a-zA-Z]{3}/.test(text)) return true
  return /[/.:@]/.test(text) && text.length >= 4 && /[a-zA-Z0-9]/.test(text)
}

function boundaryPosition(readable: string, first: number) {
  if (first === 0) return 0
  const before = readable.slice(0, first)
  // CJK text has no spaces between words; Han-to-Han transitions are normal phrase boundaries, not mid-word cuts.
  if (/\p{Script=Han}$/u.test(before)) return 1
  return /[\p{L}\p{M}\p{N}_]$/u.test(before) ? 2 : 1
}

function bestOffset(item: { text: string; readable: string; map: Hit[] }, query: string) {
  let offset = item.text.indexOf(query)
  if (offset < 0) return
  let best = { offset, position: boundaryPosition(item.readable, item.map[offset]?.start ?? 0) }
  if (!query || best.position === 0) return best
  while ((offset = item.text.indexOf(query, offset + 1)) >= 0) {
    const position = boundaryPosition(item.readable, item.map[offset]?.start ?? 0)
    if (position < best.position) {
      best = { offset, position }
      if (position === 0) break
    }
  }
  return best
}

function compare(a: Match, b: Match) {
  return (
    a.kind - b.kind ||
    b.coverage - a.coverage ||
    a.position - b.position ||
    b.score - a.score ||
    Number(b.entry.saved) - Number(a.entry.saved) ||
    b.entry.time - a.entry.time ||
    (a.entry.tier ?? 2) - (b.entry.tier ?? 2) ||
    a.entry.id.localeCompare(b.entry.id)
  )
}

function compareCompletion(a: Completion, b: Completion) {
  return compare(a, b) || a.edit.text.length - b.edit.text.length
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

function normalize(value: string) {
  const map: Hit[] = []
  let text = ""
  Array.from(graphemes.segment(value)).forEach((part) => {
    const normalized = part.segment.normalize("NFKC").toLowerCase().replace(/\s+/g, " ")
    Array.from({ length: normalized.length }, (_, index) => {
      const char = normalized[index]
      if (char === " " && text.endsWith(" ")) {
        map.at(-1)!.end = part.index + part.segment.length
        return
      }
      text += char
      map.push({ start: part.index, end: part.index + part.segment.length })
    })
  })
  return { text, map }
}

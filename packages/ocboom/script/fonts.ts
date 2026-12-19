import assert from "node:assert/strict"
import path from "node:path"
import { inflateSync } from "node:zlib"
import opentype from "opentype.js"

const modules = path.join(import.meta.dir, "../node_modules/@fontsource")

export type FontSet = {
  latinBold: opentype.Font
  latinRegular: opentype.Font
  cjkBold: opentype.Font[]
  cjkRegular: opentype.Font[]
}

export async function loadFonts(): Promise<FontSet> {
  const [latinBold, latinRegular, cjkBold, cjkRegular] = await Promise.all([
    loadWoff(path.join(modules, "jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff")),
    loadWoff(path.join(modules, "jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff")),
    loadCjk(700),
    loadCjk(400),
  ])
  return { latinBold, latinRegular, cjkBold, cjkRegular }
}

// Splits text into contiguous runs: JetBrains Mono for ASCII, the matching Noto Sans SC subset otherwise.
export function shapeRuns(text: string, size: number, latin: opentype.Font, cjk: readonly opentype.Font[]) {
  const runs = [...text].reduce(
    (list, char) => {
      const font =
        char.charCodeAt(0) < 128 && latin.charToGlyphIndex(char) > 0
          ? latin
          : latin.charToGlyphIndex(char) > 0 && !/[\p{Script=Han}\u3000-\u303F\uFF00-\uFFEF]/u.test(char)
            ? latin
            : cjk.find((face) => face.charToGlyphIndex(char) > 0)
      assert.ok(font, `Missing glyph in brand fonts for ${JSON.stringify(char)}`)
      const last = list.at(-1)
      if (last && last.font === font) {
        last.text += char
        last.advance = font.getAdvanceWidth(last.text, size)
        return list
      }
      return [...list, { font, text: char, advance: font.getAdvanceWidth(char, size) }]
    },
    [] as { font: opentype.Font; text: string; advance: number }[],
  )
  return { runs, width: runs.reduce((sum, run) => sum + run.advance, 0) }
}

export function runsToPath(
  runs: readonly { font: opentype.Font; text: string; advance: number }[],
  x: number,
  y: number,
  size: number,
  fill: string,
) {
  const glyphs = runs.reduce(
    (state, run) => ({
      x: state.x + run.advance,
      paths: [...state.paths, run.font.getPath(run.text, state.x, y, size).toPathData(1)],
    }),
    { x, paths: [] as string[] },
  )
  return `<path fill="${fill}" d="${glyphs.paths.join("")}"/>`
}

async function loadCjk(weight: 400 | 700) {
  const files = [...new Bun.Glob(`noto-sans-sc-*-${weight}-normal.woff`).scanSync(path.join(modules, "noto-sans-sc/files"))].sort()
  return Promise.all(files.map((file) => loadWoff(path.join(modules, "noto-sans-sc/files", file))))
}

async function loadWoff(file: string) {
  return opentype.parse(sfnt(await Bun.file(file).bytes()))
}

// opentype.js's bundled inflater rejects some Noto WOFF tables, so unpack WOFF 1.0 with zlib first.
function sfnt(woff: Uint8Array) {
  const view = new DataView(woff.buffer, woff.byteOffset, woff.byteLength)
  assert.equal(view.getUint32(0), 0x774f4646, "Expected a WOFF 1.0 font")
  const count = view.getUint16(12)
  const tables = Array.from({ length: count }, (_, index) => {
    const entry = 44 + index * 20
    const offset = view.getUint32(entry + 4)
    const compressed = view.getUint32(entry + 8)
    const original = view.getUint32(entry + 12)
    const raw = woff.subarray(offset, offset + compressed)
    return {
      tag: view.getUint32(entry),
      checksum: view.getUint32(entry + 16),
      data: compressed < original ? new Uint8Array(inflateSync(raw)) : raw,
    }
  })
  const directory = 12 + count * 16
  const offsets = tables.reduce(
    (list, table) => [...list, list.at(-1)! + Math.ceil(table.data.length / 4) * 4],
    [directory],
  )
  const out = new Uint8Array(offsets.at(-1)!)
  const outView = new DataView(out.buffer)
  outView.setUint32(0, view.getUint32(4))
  outView.setUint16(4, count)
  tables.forEach((table, index) => {
    outView.setUint32(12 + index * 16, table.tag)
    outView.setUint32(16 + index * 16, table.checksum)
    outView.setUint32(20 + index * 16, offsets[index])
    outView.setUint32(24 + index * 16, table.data.length)
    out.set(table.data, offsets[index])
  })
  return out.buffer
}

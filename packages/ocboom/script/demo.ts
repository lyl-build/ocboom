import assert from "node:assert/strict"
import path from "node:path"
import { Resvg } from "@resvg/resvg-js"
import { loadFonts, runsToPath, shapeRuns } from "./fonts.ts"
import { decodeApng, decodePng, encodeApng } from "./png.ts"

// Builds docs/demo-<language>.png: one looping APNG per README language that cycles through the
// framed screenshots with a caption pill in the frame's transparent top margin.
// Run `bun run demo` to regenerate, or `bun script/demo.ts --check` to verify the committed files.
const SHELL_TOP = 80 // frame-screenshots.ts MARGIN: everything from this row down is the framed screenshot
const DELAYS = [3500, 4000, 3000, 3000]
const SCENES = [
  { name: "optimize", en: "Append boom · pick a rewrite mode", zh: "末尾加 boom · 四种模式一键重写" },
  { name: "optimize-preview", en: "Switch modes & preview · never auto-sent", zh: "弹窗内切模式预览 · 绝不自动发送" },
  { name: "conversation", en: "Type 3 chars · snag paths & code from chat", zh: "敲两三个字 · 补全对话里的路径与代码" },
  { name: "library", en: "Type 3 chars · drop a saved prompt", zh: "敲两三个字 · 整段拉出常用提示词" },
]
const color = { pill: "#0E1116", edge: "#2A303B", text: "#F6F5F1", dot: "#5B616B", active: "#F5A524" }

const root = path.resolve(import.meta.dir, "../../..")
const fonts = await loadFonts()

const check = process.argv.includes("--check")
for (const language of ["en", "zh"] as const) {
  const frames = await Promise.all(
    SCENES.map(async (scene, index) => {
      const framed = decodePng(await Bun.file(path.join(root, "docs", `${scene.name}-${language}-framed.png`)).bytes())
      const layer = decodePng(new Resvg(pill(framed.width, framed.height, index, scene[language])).render().asPng())
      return { ...framed, data: composite(framed.data, layer.data, framed.width) }
    }),
  )
  const target = path.join(root, "docs", `demo-${language}.png`)
  if (!check) await Bun.write(target, encodeApng(frames, DELAYS))
  verify(decodeApng(await Bun.file(target).bytes()), frames, target)
  console.log(`${check ? "Verified" : "Generated"} docs/demo-${language}.png: ${frames.length} scenes.`)
}

function pill(width: number, height: number, active: number, caption: string) {
  const size = 17
  const shaped = shapeRuns(caption, size, fonts.latinBold, fonts.cjkBold)
  const dots = SCENES.map((_, index) => index)
  const inner = dots.length * 14 - 6 + 18 + shaped.width
  const pillWidth = Math.round(inner + 44)
  const x = Math.round((width - pillWidth) / 2)
  const y = 20
  const textX = x + 22 + dots.length * 14 - 6 + 18
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="${pillWidth - 1}" height="39" rx="19.5" fill="${color.pill}" stroke="${color.edge}"/>` +
    dots
      .map(
        (index) =>
          `<circle cx="${x + 26 + index * 14}" cy="${y + 20}" r="4" fill="${index === active ? color.active : color.dot}"/>`,
      )
      .join("") +
    runsToPath(shaped.runs, textX, y + 26, size, color.text) +
    "</svg>"
  )
}

// Straight-alpha "over" composite. The pill lives above SHELL_TOP, so screenshot pixels are untouched.
function composite(base: Uint8Array, layer: Uint8Array, width: number) {
  const out = base.slice()
  for (let i = 0; i < layer.length; i += 4) {
    const alpha = layer[i + 3] / 255
    if (!alpha) continue
    assert.ok(i / 4 / width < SHELL_TOP, "Caption pill overlaps the framed screenshot")
    const below = (out[i + 3] / 255) * (1 - alpha)
    const total = alpha + below
    for (let c = 0; c < 3; c++) out[i + c] = Math.round((layer[i + c] * alpha + out[i + c] * below) / total)
    out[i + 3] = Math.round(total * 255)
  }
  return out
}

function verify(
  decoded: ReturnType<typeof decodeApng>,
  frames: { width: number; height: number; data: Uint8Array }[],
  target: string,
) {
  const stale = `Stale ${path.relative(root, target)} (run bun run demo)`
  assert.equal(decoded.plays, 0, "The demo loops forever")
  assert.deepEqual(
    decoded.frames.map((frame) => frame.delay),
    DELAYS,
    stale,
  )
  assert.equal(decoded.width, frames[0].width, stale)
  assert.equal(decoded.height, frames[0].height, stale)
  // Compare decoded pixels, not bytes: zlib output may differ across platforms and Bun versions.
  decoded.frames.forEach((frame, index) =>
    assert.ok(Buffer.from(frame.data).equals(Buffer.from(frames[index].data)), `${stale}: scene ${index + 1} differs`),
  )
}

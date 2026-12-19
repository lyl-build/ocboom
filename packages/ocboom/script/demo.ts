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
  { name: "optimize", en: "Append boom · pick a rewrite style", zh: "末尾加 boom · 选一种重写风格" },
  { name: "optimize-preview", en: "Tab to compare · preview before replacing", zh: "弹窗按 Tab 对比 · 预览确认不自动发送" },
  { name: "conversation", en: "Type 3 chars · complete paths & code from chat", zh: "敲两三个字 · 补全对话里的路径与代码" },
  { name: "library", en: "Type 3 chars · reuse a saved prompt", zh: "敲两三个字 · 拉出收藏的常用提示词" },
]
const color = {
  pillTop: "#161D2B",
  pillBottom: "#0E1116",
  edgeTop: "#364560",
  edgeBottom: "#1C2434",
  text: "#F6F5F1",
  dot: "#5B616B",
  active: "#F5A524",
}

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
  const size = 16.5
  const shaped = shapeRuns(caption, size, fonts.latinBold, fonts.cjkBold)
  const dotD = 7
  const activeW = 18
  const dotGap = 7
  const dotsW = (SCENES.length - 1) * dotD + activeW + (SCENES.length - 1) * dotGap
  const inner = dotsW + 16 + shaped.width
  const pillWidth = Math.round(inner + 42)
  const x = Math.round((width - pillWidth) / 2)
  const y = 20
  const dotsSvg = SCENES.map((_, index) => {
    const isActive = index === active
    const itemX = x + 21 + index * (dotD + dotGap) + (index > active ? activeW - dotD : 0)
    return isActive
      ? `<rect x="${itemX}" y="${y + 16.5}" width="${activeW}" height="${dotD}" rx="3.5" fill="${color.active}"/>`
      : `<circle cx="${itemX + dotD / 2}" cy="${y + 20}" r="${dotD / 2}" fill="${color.dot}"/>`
  }).join("")
  const textX = x + 21 + dotsW + 16
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs>` +
    `<linearGradient id="pill-bg" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${color.pillTop}"/>` +
    `<stop offset="100%" stop-color="${color.pillBottom}"/>` +
    `</linearGradient>` +
    `<linearGradient id="pill-edge" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${color.edgeTop}"/>` +
    `<stop offset="100%" stop-color="${color.edgeBottom}"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<rect x="${x + 0.6}" y="${y + 0.6}" width="${pillWidth - 1.2}" height="38.8" rx="19.4" fill="url(#pill-bg)" stroke="url(#pill-edge)" stroke-width="1.2"/>` +
    dotsSvg +
    runsToPath(shaped.runs, textX, y + 25.8, size, color.text) +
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

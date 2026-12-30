import assert from "node:assert/strict"
import path from "node:path"
import { Resvg } from "@resvg/resvg-js"
import { loadFonts, runsToPath, shapeRuns } from "./fonts.ts"
import { decodePng, encodePng, type PngImage } from "./png.ts"

// Single source of truth for every generated file in docs/brand. Run `bun run brand` to regenerate,
// or `bun script/brand.ts --check` to verify the committed files are current.
const TAGLINE_EN = "Lazy typing. Lethal prompts."
const DESCRIPTOR_EN = "Chat autocomplete, prompt library & boom rewrites for OpenCode."
const TITLE_EN = `ocboom — ${TAGLINE_EN} ${DESCRIPTOR_EN}`

const TAGLINE_ZH = "少打字，写好词。"
const DESCRIPTOR_ZH = "OpenCode 终端对话补全、提示词库与 boom 草稿重写。"
const TITLE_ZH = `ocboom — ${TAGLINE_ZH} ${DESCRIPTOR_ZH}`

const palette = {
  light: {
    bg: "#F6F5F1",
    surface: "#ECEAE2",
    cardTop: "#FAF9F5",
    cardBottom: "#F1EFE7",
    border: "#D5D1C5",
    ink: "#0E1116",
    body: "#434A58",
    muted: "#525866",
    attr: "#2D3340",
    accent: "#B83B0A",
    chat: "#075985",
    modes: { clarify: "#475569", deeper: "#1D4ED8", delusional: "#9A4A08", swarm: "#BE123C" },
  },
  dark: {
    bg: "#0B0E14",
    surface: "#141923",
    cardTop: "#161D2B",
    cardBottom: "#111622",
    border: "#263042",
    ink: "#F6F5F1",
    body: "#A2AEBF",
    muted: "#94A0B4",
    attr: "#C6D0E2",
    accent: "#F5A524",
    chat: "#7AA2FF",
    modes: { clarify: "#9FB0C8", deeper: "#6EA2F7", delusional: "#EBA93E", swarm: "#E85D66" },
  },
}

// The tile keeps its own dark palette on every background, so the mark never inverts.
const tile = {
  light: "#0E1116",
  dark: "#161B24",
  edge: "#2D3648",
  ink: "#F6F5F1",
  accent: "#F5A524",
  ghost: "#8C96A8",
}

const ui = {
  shell: "#111622",
  card: "#141A26",
  cardTop: "#161D2B",
  cardBottom: "#101520",
  cardBorder: "#263146",
  cardBorderTop: "#364560",
  cardBorderBottom: "#1C2434",
  pillBg: "#171F2E",
  focus: "#7AA2FF",
  dot: "#1A2232",
}

// Ordered cool-to-hot escalation matching the 4 modes: calm baseline -> analytical depth -> ignition leap -> redline swarm.
const PERSONAS = [
  {
    key: "clarify",
    mode: "clarify",
    index: "01",
    ring: { hi: "#D7E0EE", mid: "#9FB0C8", lo: "#5B6B82" },
    label: "Clarify & structure",
    detail: "Clean draft, exact scope",
    handle: "ocboom",
    zhHandle: "ocboom",
    lines: {
      en: ["Strip noise into a clear", "prompt, keeping exact scope"],
      zh: ["理清零散草稿的结构与约束", "忠实去噪，不扩范围不脑补"],
    },
  },
  {
    key: "deeper",
    mode: "deeper",
    index: "02",
    ring: { hi: "#A9CAFF", mid: "#6EA2F7", lo: "#3B62A8" },
    label: "Deeper, not bigger",
    detail: "Primary sources & checks",
    handle: "@felixrieseberg",
    zhHandle: "@felixrieseberg",
    lines: {
      en: ["Demand primary code, local", "traces & independent proof"],
      zh: ["先读真实源码、跑本地基线", "拒绝空谈，拿独立证据验收"],
    },
  },
  {
    key: "delusional",
    mode: "ambitious",
    index: "03",
    ring: { hi: "#FBD17A", mid: "#EBA93E", lo: "#9E6618" },
    label: "A little delusional",
    detail: "100x leaps & hard proof",
    handle: "@poteto",
    zhHandle: "土豆姐 @poteto",
    lines: {
      en: ["Skip timid patches for 100x", "leaps & uncheatable checks"],
      zh: ["跳出小修小补，追求百倍跃迁", "删繁就简，用硬核压测交差"],
    },
  },
  {
    key: "swarm",
    mode: "rage",
    index: "04",
    ring: { hi: "#FFA3A8", mid: "#E85D66", lo: "#962F38" },
    label: "Swarm it! Zerg it!",
    detail: "10x swarms & no mistakes",
    handle: "@xQc",
    zhHandle: "@xQc · 整活",
    lines: {
      en: ["Skip questions, unleash", "agent swarms & test live"],
      zh: ["禁反问不废话，拉满虫群猛干", "真机跑通再汇报，绝不出错"],
    },
  },
] as const

const root = path.resolve(import.meta.dir, "../../..")
const output = path.join(root, "docs/brand")
const avatarDataTarget = path.join(import.meta.dir, "../src/avatar-data.ts")
const TUI_AVATAR_SIZE = 88
const fonts = await loadFonts()

requireContrast()

const personaRaw = new Map(
  await Promise.all(
    PERSONAS.map(async (persona) => {
      const bytes = await Bun.file(path.join(output, "personas", `${persona.key}.png`)).bytes()
      return [persona.key, Buffer.from(bytes).toString("base64")] as const
    }),
  ),
)

// Render crisp circular transparent avatars: 256px for brand cards, 168px for 2x Bento cards, 128px for social, and compact 88px for TUI.
const circularAvatars = new Map(
  PERSONAS.map((persona) => {
    const circleSvg = circularAvatarSvg(personaRaw.get(persona.key)!, persona.ring)
    return [
      persona.key,
      {
        large: png(circleSvg, 256),
        card: Buffer.from(png(circleSvg, 168)).toString("base64"),
        embed: Buffer.from(png(circleSvg, 128)).toString("base64"),
        tui: compactAvatar(png(circleSvg, TUI_AVATAR_SIZE)),
      },
    ] as const
  }),
)

const files = [
  svg("icon-light", 64, 64, "ocboom", icon(tile.light)),
  svg("icon-dark", 64, 64, "ocboom", icon(tile.dark, tile.edge)),
  svg("icon-mono-black", 64, 64, "ocboom", monoIcon("#000000")),
  svg("icon-mono-white", 64, 64, "ocboom", monoIcon("#FFFFFF")),
  ...["light", "dark"].map((mode) => {
    const p = palette[mode as keyof typeof palette]
    return svg("wordmark-" + mode, ...wordmarkSize(), "ocboom", wordmark(p.ink))
  }),
  svg("wordmark-mono-black", ...wordmarkSize(), "ocboom", wordmark("#000000")),
  svg("wordmark-mono-white", ...wordmarkSize(), "ocboom", wordmark("#FFFFFF")),
  svg("lockup-light", 560, 116, TITLE_EN, lockup(palette.light, tile.light, "en")),
  svg("lockup-dark", 560, 116, TITLE_EN, lockup(palette.dark, tile.dark, "en", tile.edge)),
  svg("lockup-zh-light", 560, 116, TITLE_ZH, lockup(palette.light, tile.light, "zh")),
  svg("lockup-zh-dark", 560, 116, TITLE_ZH, lockup(palette.dark, tile.dark, "zh", tile.edge)),
  svg("social", 1280, 640, TITLE_EN, social()),
  svg(
    "avatar",
    512,
    512,
    "ocboom",
    `<rect width="512" height="512" fill="${tile.light}"/><g transform="scale(8)">${glyph()}</g>`,
  ),
]

const bentoCards = (["en", "zh"] as const).flatMap((lang) =>
  (["light", "dark"] as const).flatMap((theme) =>
    PERSONAS.map((persona) => {
      const suffix = lang === "zh" ? `-zh-${theme}` : `-${theme}`
      const cardSvg = svg(
        `card-${persona.key}${suffix}`,
        346,
        152,
        `${persona.label} — ${persona.lines[lang].join(" ")}`,
        bentoCard(persona, theme, lang),
      )
      return [`${cardSvg.name}.png`, png(cardSvg.svg, 692)] as const
    }),
  ),
)

const outputs = [
  ...files.map((file) => [`${file.name}.svg`, new TextEncoder().encode(file.svg)] as const),
  ...[
    ["icon-light", 512],
    ["icon-dark", 512],
    ["avatar", 512],
    ["social", 1280],
  ].map(
    ([name, width]) => [`${name}.png`, png(files.find((file) => file.name === name)!.svg, width as number)] as const,
  ),
  ...PERSONAS.map((persona) => [`avatar-${persona.key}.png`, circularAvatars.get(persona.key)!.large] as const),
  ...bentoCards,
]

const check = process.argv.includes("--check")
const stale = (
  await Promise.all(
    outputs.map(async ([name, bytes]) => {
      const target = path.join(output, name)
      if (!check) return Bun.write(target, bytes).then(() => undefined)
      const file = Bun.file(target)
      if (!(await file.exists())) return name
      return Buffer.compare(Buffer.from(await file.bytes()), Buffer.from(bytes)) === 0 ? undefined : name
    }),
  )
).filter((name) => name !== undefined)
assert.deepEqual(stale, [], `Stale brand assets (run bun run brand): ${stale.join(", ")}`)
await syncAvatarData(check)
console.log(`${check ? "Verified" : "Generated"} ${outputs.length} brand files in docs/brand and src/avatar-data.ts.`)

function compactAvatar(rawPng: Uint8Array) {
  const image = decodePng(rawPng)
  const data = image.data
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) {
      data[i] = 0
      data[i + 1] = 0
      data[i + 2] = 0
      data[i + 3] = 0
      continue
    }
    data[i] = Math.min(255, Math.round(data[i] / 8) * 8)
    data[i + 1] = Math.min(255, Math.round(data[i + 1] / 8) * 8)
    data[i + 2] = Math.min(255, Math.round(data[i + 2] / 8) * 8)
    data[i + 3] = data[i + 3] > 247 ? 255 : Math.min(255, Math.round(data[i + 3] / 16) * 16)
  }
  return { image, bytes: encodePng(image) }
}

async function syncAvatarData(verifyOnly: boolean) {
  const entries = PERSONAS.map((persona) => [persona.mode, circularAvatars.get(persona.key)!.tui] as const)
  if (!verifyOnly) {
    const body = [
      "// Generated by script/brand.ts from docs/brand/personas/*.png. Run `bun run brand` to refresh.",
      "export const AVATAR_PNG_BASE64 = {",
      ...entries.map(([mode, entry]) => `  ${mode}: "${Buffer.from(entry.bytes).toString("base64")}",`),
      "} as const",
      "",
    ].join("\n")
    await Bun.write(avatarDataTarget, body)
    return
  }
  const file = Bun.file(avatarDataTarget)
  assert.ok(await file.exists(), "Missing packages/ocboom/src/avatar-data.ts (run bun run brand)")
  const text = await file.text()
  const parsed = new Map(
    [...text.matchAll(/^\s+(clarify|deeper|ambitious|rage):\s+"([A-Za-z0-9+/=]+)",$/gm)].map(
      (match) => [match[1], match[2]] as const,
    ),
  )
  assert.equal(parsed.size, entries.length, "Stale src/avatar-data.ts (run bun run brand)")
  // Compare decoded pixels, not compressed bytes: zlib output may differ across platforms and Bun versions.
  for (const [mode, expected] of entries) {
    const encoded = parsed.get(mode)
    assert.ok(encoded, `Missing ${mode} in src/avatar-data.ts (run bun run brand)`)
    const actual: PngImage = decodePng(new Uint8Array(Buffer.from(encoded, "base64")))
    assert.equal(actual.width, expected.image.width, `Stale ${mode} avatar width in src/avatar-data.ts`)
    assert.equal(actual.height, expected.image.height, `Stale ${mode} avatar height in src/avatar-data.ts`)
    assert.ok(
      Buffer.from(actual.data).equals(Buffer.from(expected.image.data)),
      `Stale ${mode} avatar pixels in src/avatar-data.ts (run bun run brand)`,
    )
  }
}

// Circular portrait with a sleek top-lit metallic bezel ring so it reads cleanly on both light and dark GitHub themes.
function circularAvatarSvg(base64Png: string, ring: { hi: string; mid: string; lo: string }) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<defs>` +
    `<clipPath id="c"><circle cx="128" cy="128" r="115"/></clipPath>` +
    `<linearGradient id="ring" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${ring.hi}"/>` +
    `<stop offset="48%" stop-color="${ring.mid}"/>` +
    `<stop offset="100%" stop-color="${ring.lo}"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<circle cx="128" cy="128" r="124.5" fill="#0B0E14" fill-opacity="0.46"/>` +
    `<circle cx="128" cy="128" r="119.5" fill="#0B0E14" stroke="url(#ring)" stroke-width="4.5"/>` +
    `<image href="data:image/png;base64,${base64Png}" x="13" y="13" width="230" height="230" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>` +
    `<circle cx="128" cy="128" r="115.2" fill="none" stroke="#0B0E14" stroke-opacity="0.72" stroke-width="1.6"/>` +
    `</svg>`
  )
}

// The mark: a terminal chevron (`›`), an electric-amber boom spark (`✦`), and a subtle ghost glint.
function glyph(ink = tile.ink, accent = tile.accent, ghost = tile.ghost) {
  return (
    `<path d="M10.5 21 L21 32 L10.5 43" fill="none" stroke="${ink}" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>` +
    spark(41.5, 33.5, 13.5, accent, 0.08) +
    spark(52.5, 16.5, 4.4, ghost, 0.14)
  )
}

function spark(cx: number, cy: number, r: number, fill: string, waist = 0.08) {
  const c = round(r * waist)
  const top = round(cy - r)
  const bottom = round(cy + r)
  const left = round(cx - r)
  const right = round(cx + r)
  return (
    `<path fill="${fill}" d="` +
    `M${round(cx)} ${top} ` +
    `Q${round(cx + c)} ${round(cy - c)} ${right} ${round(cy)} ` +
    `Q${round(cx + c)} ${round(cy + c)} ${round(cx)} ${bottom} ` +
    `Q${round(cx - c)} ${round(cy + c)} ${left} ${round(cy)} ` +
    `Q${round(cx - c)} ${round(cy - c)} ${round(cx)} ${top} Z"/>`
  )
}

function icon(fill: string, edge?: string) {
  const stroke = edge ? ` stroke="${edge}" stroke-width="1.5"` : ""
  return `<rect x="2" y="2" width="60" height="60" rx="15" fill="${fill}"${stroke}/>${glyph()}`
}

// Single-color icons cut the mark out of the tile; the ghost glint stays at half strength.
function monoIcon(color: string) {
  return (
    `<mask id="m"><rect width="64" height="64" fill="#fff"/>${glyph("#000", "#000", "#808080")}</mask>` +
    `<rect x="2" y="2" width="60" height="60" rx="15" fill="${color}" mask="url(#m)"/>`
  )
}

function wordmarkSize() {
  const box = fonts.latinBold.getPath("ocboom", 0, 0, 64).getBoundingBox()
  return [Math.ceil(fonts.latinBold.getAdvanceWidth("ocboom", 64)), Math.ceil(-box.y1 + 10)] as const
}

function wordmark(ink: string, x = 0, baseline = wordmarkSize()[1] - 4, size = 64) {
  return textBold("ocboom", x, baseline, size, ink)
}

function lockup(p: (typeof palette)["light"], fill: string, lang: "en" | "zh", edge?: string) {
  const taglineParts =
    lang === "zh"
      ? (["少打字，", "写好词。"] as const)
      : (["Lazy typing. ", "Lethal prompts."] as const)
  const taglineSize = lang === "zh" ? 21.5 : 20.5
  const commaKern = lang === "zh" ? -4.5 : 0
  const firstTagW = measureBold(taglineParts[0], taglineSize) + commaKern
  const secondTagW = measureBold(taglineParts[1], taglineSize)
  const wordW = measureBold("ocboom", 50)
  const iconBox = 86
  const gap = 22
  const blockW = iconBox + gap + Math.max(wordW, firstTagW + secondTagW)
  const startX = round((560 - blockW) / 2)
  const textX = round(startX + iconBox + gap)

  return (
    `<g transform="translate(${startX} 15) scale(${round(iconBox / 64)})">${icon(fill, edge)}</g>` +
    wordmark(p.ink, textX, 58, 50) +
    textBold(taglineParts[0], textX + 1, 93, taglineSize, p.ink) +
    textBold(taglineParts[1], round(textX + 1 + firstTagW), 93, taglineSize, p.accent)
  )
}

function bentoCard(persona: (typeof PERSONAS)[number], theme: "light" | "dark", lang: "en" | "zh") {
  const p = palette[theme]
  const isDark = theme === "dark"
  const x = 5
  const y = 5
  const w = 336
  const h = 142
  const modeTone = p.modes[persona.key]
  const edgeTop = isDark ? persona.ring.mid : modeTone
  const edgeMid = isDark ? ui.cardBorderTop : "#DCD8CC"
  const edgeBottom = isDark ? ui.cardBorderBottom : "#D0CBBF"
  const eyebrow = lang === "zh" ? persona.zhHandle : persona.handle
  const indexW = measureBold(persona.index, 11)
  const dotGap = measureRegular(" · ", 11)
  const titleW = measureBold(persona.label, 15)
  const bodySize = lang === "zh" ? 12.2 : 11.6
  const [line1, line2] = persona.lines[lang]
  assert.ok(titleW <= 202, `Bento title overflow: ${persona.label} (${titleW}px)`)
  assert.ok(measureRegular(line1, bodySize) <= 202, `Bento line 1 overflow: ${line1}`)
  assert.ok(measureRegular(line2, bodySize) <= 202, `Bento line 2 overflow: ${line2}`)

  const shadow = isDark
    ? `<rect x="${x}" y="${y + 2}" width="${w}" height="${h}" rx="18" fill="#000000" fill-opacity="0.24"/>`
    : `<rect x="${x}" y="${y + 2}" width="${w}" height="${h}" rx="18" fill="#0E1116" fill-opacity="0.04"/>` +
      `<rect x="${x}" y="${y + 1}" width="${w}" height="${h}" rx="18" fill="#0E1116" fill-opacity="0.02"/>`

  return (
    `<defs>` +
    `<clipPath id="clip"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18"/></clipPath>` +
    `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${p.cardTop}"/>` +
    `<stop offset="100%" stop-color="${p.cardBottom}"/>` +
    `</linearGradient>` +
    `<linearGradient id="edge" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${edgeTop}" stop-opacity="${isDark ? 0.42 : 0.24}"/>` +
    `<stop offset="32%" stop-color="${edgeMid}" stop-opacity="0.9"/>` +
    `<stop offset="100%" stop-color="${edgeBottom}" stop-opacity="0.95"/>` +
    `</linearGradient>` +
    `<linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0%" stop-color="${edgeTop}" stop-opacity="0"/>` +
    `<stop offset="24%" stop-color="${edgeTop}" stop-opacity="${isDark ? 0.72 : 0.36}"/>` +
    `<stop offset="50%" stop-color="${isDark ? persona.ring.hi : edgeTop}" stop-opacity="${isDark ? 0.96 : 0.62}"/>` +
    `<stop offset="76%" stop-color="${edgeTop}" stop-opacity="${isDark ? 0.72 : 0.36}"/>` +
    `<stop offset="100%" stop-color="${edgeTop}" stop-opacity="0"/>` +
    `</linearGradient>` +
    `<radialGradient id="glow" cx="18%" cy="10%" r="65%">` +
    `<stop offset="0%" stop-color="${edgeTop}" stop-opacity="${isDark ? 0.12 : 0.05}"/>` +
    `<stop offset="65%" stop-color="${edgeTop}" stop-opacity="0"/>` +
    `</radialGradient>` +
    `</defs>` +
    shadow +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="url(#bg)"/>` +
    `<g clip-path="url(#clip)">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#glow)"/>` +
    `<rect x="${x + 28}" y="${y}" width="${w - 56}" height="1.8" rx="0.9" fill="url(#bar)"/>` +
    `</g>` +
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="17.5" fill="none" stroke="url(#edge)" stroke-width="1"/>` +
    `<image href="data:image/png;base64,${circularAvatars.get(persona.key)!.card}" x="${x + 18}" y="${y + 29}" width="84" height="84"/>` +
    textBold(persona.index, x + 118, y + 37, 11, modeTone) +
    textRegular(" · ", round(x + 118 + indexW), y + 37, 11, p.muted) +
    textBold(eyebrow, round(x + 118 + indexW + dotGap), y + 37, 11, p.muted) +
    textBold(persona.label, x + 118, y + 62, 15, p.ink) +
    textRegular(line1, x + 118, y + 90, bodySize, p.body) +
    textRegular(line2, x + 118, y + 111, bodySize, p.body)
  )
}

function social() {
  const p = palette.dark
  const dots = Array.from({ length: 44 }, (_, gx) =>
    Array.from({ length: 22 }, (_, gy) => `<circle cx="${26 + gx * 28.5}" cy="${24 + gy * 28.5}" r="1" fill="${ui.dot}"/>`).join(""),
  ).join("")

  const cmd = "opencode plugin add @ocboom/opencode"
  const draftLine1 = "flight sim drops to 12 fps with 30 planes,"
  const draftLine2 = "fix render loop & hitreg "
  const boomX = 88 + measureRegular(draftLine2, 15)
  const boomEndX = boomX + measureBold("boom", 15)

  const cardW = 286
  const cardH = 244
  const cardDefs =
    `<radialGradient id="bg-warm" cx="22%" cy="30%" r="44%">` +
    `<stop offset="0%" stop-color="${p.accent}" stop-opacity="0.06"/>` +
    `<stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<radialGradient id="bg-cool" cx="75%" cy="48%" r="46%">` +
    `<stop offset="0%" stop-color="${ui.focus}" stop-opacity="0.055"/>` +
    `<stop offset="100%" stop-color="${ui.focus}" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<linearGradient id="card-bg" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${ui.cardTop}"/>` +
    `<stop offset="100%" stop-color="${ui.cardBottom}"/>` +
    `</linearGradient>` +
    `<linearGradient id="panel-edge" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${ui.cardBorderTop}" stop-opacity="0.92"/>` +
    `<stop offset="100%" stop-color="${ui.cardBorderBottom}" stop-opacity="0.95"/>` +
    `</linearGradient>` +
    `<linearGradient id="cmd-edge" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${p.accent}" stop-opacity="0.34"/>` +
    `<stop offset="32%" stop-color="${ui.cardBorderTop}" stop-opacity="0.88"/>` +
    `<stop offset="100%" stop-color="${ui.cardBorderBottom}" stop-opacity="0.95"/>` +
    `</linearGradient>` +
    `<clipPath id="composer-clip"><rect x="64" y="376" width="514" height="106" rx="12"/></clipPath>` +
    PERSONAS.map((persona, index) => {
      const col = index % 2
      const row = Math.floor(index / 2)
      const x = 626 + col * (cardW + 18)
      const y = 58 + row * (cardH + 18)
      const key = persona.key
      return (
        `<clipPath id="card-clip-${key}"><rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="16"/></clipPath>` +
        `<linearGradient id="card-edge-${key}" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0%" stop-color="${persona.ring.mid}" stop-opacity="0.46"/>` +
        `<stop offset="28%" stop-color="${ui.cardBorderTop}" stop-opacity="0.88"/>` +
        `<stop offset="100%" stop-color="${ui.cardBorderBottom}" stop-opacity="0.95"/>` +
        `</linearGradient>` +
        `<linearGradient id="card-bar-${key}" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0%" stop-color="${persona.ring.mid}" stop-opacity="0"/>` +
        `<stop offset="20%" stop-color="${persona.ring.mid}" stop-opacity="0.72"/>` +
        `<stop offset="50%" stop-color="${persona.ring.hi}" stop-opacity="1"/>` +
        `<stop offset="80%" stop-color="${persona.ring.mid}" stop-opacity="0.72"/>` +
        `<stop offset="100%" stop-color="${persona.ring.mid}" stop-opacity="0"/>` +
        `</linearGradient>` +
        `<radialGradient id="card-glow-${key}" cx="50%" cy="0%" r="72%" fx="50%" fy="0%">` +
        `<stop offset="0%" stop-color="${persona.ring.mid}" stop-opacity="0.14"/>` +
        `<stop offset="55%" stop-color="${persona.ring.mid}" stop-opacity="0.03"/>` +
        `<stop offset="100%" stop-color="${persona.ring.mid}" stop-opacity="0"/>` +
        `</radialGradient>`
      )
    }).join("")

  const cards = PERSONAS.map((persona, index) => {
    const col = index % 2
    const row = Math.floor(index / 2)
    const x = 626 + col * (cardW + 18)
    const y = 58 + row * (cardH + 18)
    const cx = x + cardW / 2
    const avatarSize = 98
    const handleW = measureBold(persona.handle, 12.5)
    const pillW = Math.ceil(handleW + 24)
    const pillX = cx - pillW / 2
    const labelW = measureBold(persona.label, 16)
    const detailW = measureRegular(persona.detail, 12.2)

    return (
      `<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="16" fill="url(#card-bg)"/>` +
      `<g clip-path="url(#card-clip-${persona.key})">` +
      `<rect x="${x}" y="${y}" width="${cardW}" height="128" fill="url(#card-glow-${persona.key})"/>` +
      `<rect x="${x + 22}" y="${y}" width="${cardW - 44}" height="2" rx="1" fill="url(#card-bar-${persona.key})"/>` +
      `</g>` +
      `<rect x="${x + 0.6}" y="${y + 0.6}" width="${cardW - 1.2}" height="${cardH - 1.2}" rx="15.4" fill="none" stroke="url(#card-edge-${persona.key})" stroke-width="1.2"/>` +
      `<g opacity="0.88">${textBold(persona.index, x + 16, y + 26, 11, persona.ring.hi)}</g>` +
      `<image href="data:image/png;base64,${circularAvatars.get(persona.key)!.embed}" x="${round(cx - avatarSize / 2)}" y="${y + 20}" width="${avatarSize}" height="${avatarSize}"/>` +
      textBold(persona.label, cx - labelW / 2, y + 148, 16, p.ink) +
      textRegular(persona.detail, cx - detailW / 2, y + 174, 12.2, p.muted) +
      `<rect x="${round(pillX)}" y="${y + 194}" width="${pillW}" height="28" rx="14" fill="${ui.pillBg}" stroke="${persona.ring.mid}" stroke-opacity="0.28" stroke-width="1"/>` +
      textBold(persona.handle, cx - handleW / 2, y + 212.5, 12.5, persona.handle === "ocboom" ? p.accent : p.attr)
    )
  }).join("")

  const leftNote = "OpenCode ≥ 2.3 TUI · Uses your active model · MIT"
  const footerNote = "Preview dialog opens first · Enter still sends · @file kept"
  const footerW = measureRegular(footerNote, 13)
  const bridgeLabel = "→ 4 styles"
  const bridgeW = measureBold(bridgeLabel, 11)

  return (
    `<defs>${cardDefs}</defs>` +
    `<rect width="1280" height="640" fill="${p.bg}"/>` +
    `<rect width="1280" height="640" fill="url(#bg-warm)"/>` +
    `<rect width="1280" height="640" fill="url(#bg-cool)"/>` +
    dots +
    // Left column: brand identity, bold headline, live boom trigger box, install chip.
    `<g transform="translate(64 58) scale(1.375)">${icon(tile.dark, tile.edge)}</g>` +
    wordmark(p.ink, 172, 126, 72) +
    textBold("Lazy typing.", 64, 226, 54, p.ink) +
    textBold("Lethal prompts.", 64, 290, 54, p.accent) +
    textRegular("Autocomplete, prompt library & boom rewrites.", 66, 336, 17.5, p.muted) +
    // Mini composer showing rough draft + boom trigger with clipped focus rail
    `<rect x="64" y="376" width="514" height="106" rx="12" fill="url(#card-bg)"/>` +
    `<g clip-path="url(#composer-clip)">` +
    `<rect x="64" y="376" width="4" height="106" fill="${ui.focus}"/>` +
    `</g>` +
    `<rect x="64.6" y="376.6" width="512.8" height="104.8" rx="11.4" fill="none" stroke="url(#panel-edge)" stroke-width="1.2"/>` +
    textBold("DRAFT + BOOM", 88, 402, 11, p.muted) +
    `<g opacity="0.82">${textBold(bridgeLabel, 558 - bridgeW, 402, 11, p.accent)}</g>` +
    textRegular(draftLine1, 88, 434, 15, p.ink) +
    textRegular(draftLine2, 88, 460, 15, p.ink) +
    textBold("boom", boomX, 460, 15, p.accent) +
    `<rect x="${round(boomEndX + 3)}" y="446" width="8" height="17" rx="1.5" fill="${p.accent}"/>` +
    // Install command bar matching the elevated card border system
    `<rect x="64" y="510" width="514" height="54" rx="12" fill="url(#card-bg)"/>` +
    `<rect x="64.6" y="510.6" width="512.8" height="52.8" rx="11.4" fill="none" stroke="url(#cmd-edge)" stroke-width="1.2"/>` +
    textBold("$", 86, 543, 18, p.accent) +
    textBold(cmd, 110, 543, 16.5, p.ink) +
    textRegular(leftNote, 66, 602, 13, p.muted) +
    // Right column: 2x2 high-impact persona card grid
    cards +
    textRegular(footerNote, 626 + (590 - footerW) / 2, 602, 13, p.muted)
  )
}

function svg(name: string, width: number, height: number, title: string, body: string) {
  const escaped = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  return {
    name,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title"><title id="title">${escaped}</title>${body}</svg>\n`,
  }
}

function measureBold(value: string, size: number) {
  return shapeRuns(value, size, fonts.latinBold, fonts.cjkBold).width
}

function measureRegular(value: string, size: number) {
  return shapeRuns(value, size, fonts.latinRegular, fonts.cjkRegular).width
}

function textBold(value: string, x: number, y: number, size: number, fill: string) {
  return runsToPath(shapeRuns(value, size, fonts.latinBold, fonts.cjkBold).runs, x, y, size, fill)
}

function textRegular(value: string, x: number, y: number, size: number, fill: string) {
  return runsToPath(shapeRuns(value, size, fonts.latinRegular, fonts.cjkRegular).runs, x, y, size, fill)
}

function png(source: string, width: number) {
  return new Resvg(source, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: false } })
    .render()
    .asPng()
}

function round(value: number) {
  return Math.round(value * 100) / 100
}

// Text pairs meet WCAG AA (ink AAA); graphic pairs meet the 3:1 non-text minimum.
function requireContrast() {
  const pairs = [
    ...Object.values(palette).flatMap((p) => [
      [p.ink, p.bg, 7] as const,
      [p.ink, p.surface, 7] as const,
      [p.ink, p.cardTop, 7] as const,
      [p.ink, p.cardBottom, 7] as const,
      [p.body, p.cardTop, 4.5] as const,
      [p.body, p.cardBottom, 4.5] as const,
      [p.muted, p.bg, 4.5] as const,
      [p.muted, p.surface, 4.5] as const,
      [p.muted, p.cardTop, 4.5] as const,
      [p.muted, p.cardBottom, 4.5] as const,
      [p.attr, p.bg, 7] as const,
      [p.accent, p.bg, 4.5] as const,
      [p.accent, p.surface, 4.5] as const,
      [p.accent, p.cardTop, 4.5] as const,
      [p.accent, p.cardBottom, 4.5] as const,
      [p.chat, p.surface, 4.5] as const,
      ...Object.values(p.modes).flatMap((color) => [
        [color, p.bg, 4.5] as const,
        [color, p.cardTop, 4.5] as const,
        [color, p.cardBottom, 4.5] as const,
      ]),
    ]),
    ...[tile.light, tile.dark].flatMap((fill) => [
      [tile.ink, fill, 7] as const,
      [tile.accent, fill, 4.5] as const,
      [tile.ghost, fill, 3] as const,
    ]),
    [palette.dark.ink, ui.card, 7] as const,
    [palette.dark.muted, ui.card, 4.5] as const,
    [palette.dark.attr, ui.pillBg, 7] as const,
    [palette.dark.accent, ui.pillBg, 4.5] as const,
    [palette.dark.ink, ui.shell, 7] as const,
    [palette.dark.accent, ui.shell, 4.5] as const,
  ]
  pairs.forEach(([fg, bg, minimum]) =>
    assert.ok(ratio(fg, bg) >= minimum, `${fg} on ${bg} is ${ratio(fg, bg).toFixed(2)}:1, below ${minimum}:1`),
  )
}

function ratio(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

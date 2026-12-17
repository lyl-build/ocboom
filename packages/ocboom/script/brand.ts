import assert from "node:assert/strict"
import path from "node:path"
import { Resvg } from "@resvg/resvg-js"
import opentype from "opentype.js"

// Single source of truth for every file in docs/brand. Run `bun run brand` to regenerate,
// or `bun script/brand.ts --check` to verify the committed files are current.
const TAGLINE = "Lazy typing. Lethal prompts."
const DESCRIPTOR = "Chat autocomplete, prompt library & boom rewrites for OpenCode."
const TITLE = `ocboom — ${TAGLINE} ${DESCRIPTOR}`

const palette = {
  light: {
    bg: "#F6F5F1",
    surface: "#ECEAE2",
    border: "#D5D1C5",
    ink: "#0E1116",
    muted: "#525866",
    attr: "#2D3340",
    accent: "#B83B0A",
    modes: { clarify: "#9A5B00", deeper: "#C2410C", unreal: "#075985", rage: "#B91C1C" },
  },
  dark: {
    bg: "#0B0E14",
    surface: "#141923",
    border: "#263042",
    ink: "#F6F5F1",
    muted: "#94A0B4",
    attr: "#BAC6DA",
    accent: "#F5A524",
    modes: { clarify: "#F5A524", deeper: "#FFA94D", unreal: "#38BDF8", rage: "#F87171" },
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

// Surface tones used inside the social card's vector TUI preview, mirroring OpenCode's focus rail.
const ui = {
  shell: "#111622",
  popup: "#171D2B",
  composer: "#0E121B",
  selected: "#1E2B45",
  selectedBorder: "#2D3B55",
  focus: "#7AA2FF",
  dot: "#1A2232",
}

const root = path.resolve(import.meta.dir, "../../..")
const output = path.join(root, "docs/brand")
const fonts = {
  bold: await font(700),
  regular: await font(400),
}

requireContrast()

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
  svg("lockup-light", 720, 278, TITLE, lockup(palette.light, tile.light)),
  svg("lockup-dark", 720, 278, TITLE, lockup(palette.dark, tile.dark, tile.edge)),
  svg("social", 1280, 640, TITLE, social()),
  svg(
    "avatar",
    512,
    512,
    "ocboom",
    `<rect width="512" height="512" fill="${tile.light}"/><g transform="scale(8)">${glyph()}</g>`,
  ),
]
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
console.log(`${check ? "Verified" : "Generated"} ${outputs.length} brand files in docs/brand.`)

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

// Vector counterparts to the plugin's four boom emojis (✨, 🔥, 🚀, 🤬) on a shared 16-unit box
// so both the lockup and social card match the real OpenCode TUI without relying on system emoji fonts.
function modeIcon(
  kind: keyof (typeof palette)["dark"]["modes"],
  cx: number,
  cy: number,
  scale: number,
  p: (typeof palette)["light"],
  cutout: string,
) {
  if (kind === "clarify") {
    const color = p.modes.clarify
    return (
      `<g transform="translate(${round(cx)} ${round(cy)}) scale(${scale})">` +
      spark(-1.4, 1.0, 6.2, color, 0.08) +
      spark(4.7, -4.5, 2.9, color, 0.1) +
      spark(5.1, 4.7, 2.0, color, 0.12) +
      "</g>"
    )
  }
  if (kind === "deeper") {
    return (
      `<g transform="translate(${round(cx)} ${round(cy)}) scale(${scale})">` +
      `<path d="M1.2 -8.2 C2.8 -4.4 6.8 -2.1 6.8 2.5 C6.8 6.4 3.8 8.6 0 8.6 C-3.9 8.6 -6.8 6.0 -6.8 2.1 C-6.8 -1.0 -5.0 -3.1 -3.4 -4.8 C-3.5 -3.0 -2.6 -2.0 -1.5 -1.7 C-2.0 -4.5 -0.6 -6.7 1.2 -8.2 Z" fill="${p.modes.deeper}"/>` +
      `<path d="M0.4 -1.4 C1.5 0.5 3.1 1.7 3.1 3.9 C3.1 5.6 1.8 6.8 0 6.8 C-1.8 6.8 -3.0 5.6 -3.0 3.9 C-3.0 2.4 -1.9 1.3 -0.9 0.4 C-0.9 1.2 -0.4 1.7 0.2 1.8 C-0.1 0.5 0.1 -0.6 0.4 -1.4 Z" fill="${p.modes.clarify}"/>` +
      "</g>"
    )
  }
  if (kind === "unreal") {
    return (
      `<g transform="translate(${round(cx)} ${round(cy)}) scale(${scale}) rotate(45)">` +
      `<path d="M0 -8.4 C3.4 -5.4 4.0 -1.0 3.2 4.0 L-3.2 4.0 C-4.0 -1.0 -3.4 -5.4 0 -8.4 Z" fill="${p.modes.unreal}"/>` +
      `<path d="M-3.3 0.6 L-6.8 5.0 L-3.0 4.0 Z M3.3 0.6 L6.8 5.0 L3.0 4.0 Z" fill="${p.modes.unreal}"/>` +
      `<circle cx="0" cy="-1.6" r="1.65" fill="${cutout}"/>` +
      `<path d="M-2.0 4.6 L0 8.6 L2.0 4.6 Z" fill="${p.modes.deeper}"/>` +
      "</g>"
    )
  }
  return (
    `<g transform="translate(${round(cx)} ${round(cy)}) scale(${scale})">` +
    `<circle cx="0" cy="0" r="7.4" fill="${p.modes.rage}"/>` +
    `<path d="M-4.6 -3.2 L-1.2 -1.2 M4.6 -3.2 L1.2 -1.2" fill="none" stroke="${cutout}" stroke-width="1.5" stroke-linecap="round"/>` +
    `<circle cx="-2.6" cy="-0.5" r="1.05" fill="${cutout}"/>` +
    `<circle cx="2.6" cy="-0.5" r="1.05" fill="${cutout}"/>` +
    `<rect x="-4.8" y="1.8" width="9.6" height="3.1" rx="0.9" fill="${cutout}"/>` +
    `<path d="M-2.7 2.6 V4.1 M0 2.6 V4.1 M2.7 2.6 V4.1" stroke="${p.modes.rage}" stroke-width="1.05" stroke-linecap="round"/>` +
    "</g>"
  )
}

function arrowGlyph(x: number, y: number, color: string) {
  return `<path d="M${round(x)} ${round(y)} H${round(x + 14)} M${round(x + 9.5)} ${round(y - 4.4)} L${round(x + 14.5)} ${round(y)} L${round(x + 9.5)} ${round(y + 4.4)}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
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
  const box = fonts.bold.getPath("ocboom", 0, 0, 64).getBoundingBox()
  return [Math.ceil(fonts.bold.getAdvanceWidth("ocboom", 64)), Math.ceil(-box.y1 + 10)] as const
}

function blinkStyle() {
  return (
    "<style>" +
    "@media (prefers-reduced-motion: no-preference) {" +
    " .ocboom-cursor { animation: ocboom-blink 1.15s steps(1, end) infinite; }" +
    " @keyframes ocboom-blink { 0%, 54% { opacity: 1; } 55%, 100% { opacity: 0.16; } }" +
    "}" +
    "</style>"
  )
}

function wordmark(ink: string, x = 0, baseline = wordmarkSize()[1] - 4, size = 64) {
  return text(fonts.bold, "ocboom", x, baseline, size, ink)
}

function lockup(p: (typeof palette)["light"], fill: string, edge?: string) {
  const pillText = "OpenCode TUI"
  const pillW = Math.ceil(fonts.bold.getAdvanceWidth(pillText, 12) + 24)
  const pillX = 704 - pillW

  const barY = 140
  const barH = 124
  const barCenterY = barY + barH / 2
  const prefix = "› "
  const lines = [
    "fix the flaky checkout test, the",
    "sleep thing, dont just bump the",
    "timeout, other tests too? ",
  ] as const
  const trigger = "boom"
  const x0 = 40
  const xText = x0 + fonts.bold.getAdvanceWidth(prefix, 13)
  const y1 = barCenterY - 18
  const y2 = barCenterY + 4
  const y3 = barCenterY + 26
  const xBoom = xText + fonts.regular.getAdvanceWidth(lines[2], 13)
  const xCursor = xBoom + fonts.bold.getAdvanceWidth(trigger, 13) + 3
  const leftEnd = Math.max(
    xText + fonts.regular.getAdvanceWidth(lines[0], 13),
    xText + fonts.regular.getAdvanceWidth(lines[1], 13),
    xCursor + 7,
  )

  const cardW = 320
  const cardX = 692 - cardW
  const cardY = barY + 10
  const rowH = 26
  const cardH = rowH * 4
  const xArrow = (leftEnd + cardX - 14.5) / 2

  const modes = [
    ["clarify", "Clarify & structure", undefined],
    ["deeper", "Deeper, not bigger", "@felixrieseberg"],
    ["unreal", "Unreal, yet provable", "@poteto"],
    ["rage", "Get back to work", "@xQc"],
  ] as const

  const rows = modes
    .map(([kind, label, source], index) => {
      const y = cardY + index * rowH
      const divider =
        index > 0 ? `<line x1="${cardX}" y1="${y}" x2="${cardX + cardW}" y2="${y}" stroke="${p.border}"/>` : ""
      const attr = source
        ? text(fonts.regular, source, cardX + cardW - 14 - fonts.regular.getAdvanceWidth(source, 11), y + 17, 11, p.attr)
        : ""
      return (
        divider +
        modeIcon(kind, cardX + 18, y + rowH / 2, 0.84, p, p.bg) +
        text(fonts.bold, label, cardX + 34, y + 17.2, 12.2, p.ink) +
        attr
      )
    })
    .join("")

  return (
    blinkStyle() +
    "<defs>" +
    `<clipPath id="lockup-modes"><rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="8"/></clipPath>` +
    "</defs>" +
    `<g transform="translate(16 14) scale(1.625)">${icon(fill, edge)}</g>` +
    wordmark(p.ink, 142, 58, 56) +
    `<rect x="${pillX}" y="22" width="${pillW}" height="28" rx="14" fill="${p.surface}" stroke="${p.border}"/>` +
    text(fonts.bold, pillText, pillX + 12, 40, 12, p.muted) +
    text(fonts.bold, TAGLINE, 144, 92, 23, p.ink) +
    text(fonts.regular, DESCRIPTOR, 144, 118, 13.8, p.muted) +
    `<rect x="16" y="${barY}" width="688" height="${barH}" rx="12" fill="${p.surface}" stroke="${p.border}"/>` +
    `<rect x="27" y="${barCenterY - 30}" width="3.5" height="60" rx="1.75" fill="${p.accent}"/>` +
    text(fonts.bold, prefix, x0, y1, 13, p.muted) +
    text(fonts.regular, lines[0], xText, y1, 13, p.ink) +
    text(fonts.regular, lines[1], xText, y2, 13, p.ink) +
    text(fonts.regular, lines[2], xText, y3, 13, p.ink) +
    text(fonts.bold, trigger, xBoom, y3, 13, p.accent) +
    `<rect class="ocboom-cursor" x="${round(xCursor)}" y="${y3 - 11}" width="7" height="13.5" rx="1.5" fill="${p.accent}"/>` +
    arrowGlyph(xArrow, barCenterY, p.muted) +
    `<g clip-path="url(#lockup-modes)">` +
    `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" fill="${p.bg}"/>` +
    rows +
    "</g>" +
    `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="8" fill="none" stroke="${p.border}"/>`
  )
}

function social() {
  const p = palette.dark
  const dots = Array.from({ length: 44 }, (_, gx) =>
    Array.from({ length: 22 }, (_, gy) => `<circle cx="${26 + gx * 28.5}" cy="${24 + gy * 28.5}" r="1" fill="${ui.dot}"/>`).join(""),
  ).join("")

  const badge = (y: number, tag: string, tagColor: string, copy: string) => {
    const w = 68
    const tw = fonts.bold.getAdvanceWidth(tag, 12.5)
    return (
      `<rect x="68" y="${y - 20}" width="${w}" height="26" rx="6" fill="${p.surface}" stroke="${p.border}"/>` +
      text(fonts.bold, tag, 68 + (w - tw) / 2, y - 3, 12.5, tagColor) +
      text(fonts.regular, copy, 150, y - 2, 17, p.muted)
    )
  }

  const modeRow = (
    y: number,
    kind: keyof (typeof palette)["dark"]["modes"],
    title: string,
    detail: string,
    source: string | undefined,
    selected: boolean,
  ) => {
    const fill = selected ? ui.selected : ui.popup
    const rail = selected ? ui.focus : p.border
    const titleX = 684
    const detailX = 876
    const sourceX = source ? 1176 - fonts.regular.getAdvanceWidth(source, 11.5) : 0
    return (
      `<rect x="646" y="${y}" width="546" height="44" fill="${fill}"/>` +
      `<rect x="646" y="${y}" width="4" height="44" fill="${rail}"/>` +
      modeIcon(kind, 666, y + 22, 0.98, p, fill) +
      text(fonts.bold, title, titleX, y + 27, 13.5, p.ink) +
      text(fonts.regular, detail, detailX, y + 27, 12, p.muted) +
      (source ? text(fonts.regular, source, sourceX, y + 27, 11.5, selected ? p.ink : p.attr) : "")
    )
  }

  const cmd = "opencode plugin add @ocboom/opencode"
  const statusPill = "Enter still sends"
  const statusW = Math.ceil(fonts.bold.getAdvanceWidth(statusPill, 12) + 22)
  const statusX = 1192 - statusW

  const draftLine2 = "thing, dont bump timeout, others? "
  const boomX = 668 + fonts.regular.getAdvanceWidth(draftLine2, 13.5)
  const boomEndX = boomX + fonts.bold.getAdvanceWidth("boom", 13.5)

  return (
    "<defs>" +
    `<clipPath id="popup-clip"><rect x="646" y="210" width="546" height="214" rx="8"/></clipPath>` +
    `<clipPath id="composer-clip"><rect x="646" y="438" width="546" height="86" rx="8"/></clipPath>` +
    "</defs>" +
    `<rect width="1280" height="640" fill="${p.bg}"/>` +
    dots +
    // Left column: identity, punchy headline, 3 superpowers, install chip.
    `<g transform="translate(68 64) scale(1.375)">${icon(tile.dark, tile.edge)}</g>` +
    wordmark(p.ink, 176, 132, 74) +
    text(fonts.bold, "Lazy typing.", 68, 232, 52, p.ink) +
    text(fonts.bold, "Lethal prompts.", 68, 294, 52, p.accent) +
    text(fonts.regular, "Autocomplete & boom rewrites for OpenCode.", 70, 338, 18.5, p.muted) +
    badge(406, "CHAT", ui.focus, "Snag paths, tables & code in 3 chars") +
    badge(448, "VAULT", p.accent, "Drop saved prompts without retyping") +
    badge(490, "BOOM", p.modes.deeper, "Detonate rough drafts into 4 modes") +
    `<rect x="68" y="534" width="512" height="50" rx="10" fill="${p.surface}" stroke="${p.border}"/>` +
    text(fonts.bold, "$", 88, 565, 17.5, p.accent) +
    text(fonts.bold, cmd, 112, 565, 16.5, p.ink) +
    // Right column: framed OpenCode TUI vector scene showing the 4 boom modes.
    `<rect x="626" y="60" width="586" height="524" rx="18" fill="${ui.shell}" stroke="${ui.selectedBorder}" stroke-width="1.5"/>` +
    `<circle cx="654" cy="84" r="5" fill="${tile.edge}"/>` +
    `<circle cx="672" cy="84" r="5" fill="${tile.edge}"/>` +
    `<circle cx="690" cy="84" r="5" fill="${tile.edge}"/>` +
    text(fonts.bold, "OpenCode · TUI", 712, 89, 13.5, p.muted) +
    `<rect x="${statusX}" y="71" width="${statusW}" height="26" rx="13" fill="${ui.selected}" stroke="${ui.selectedBorder}"/>` +
    text(fonts.bold, statusPill, statusX + 11, 88, 12, ui.focus) +
    `<line x1="627" y1="108" x2="1211" y2="108" stroke="${p.border}"/>` +
    // Conversation turn above the popup.
    `<rect x="646" y="126" width="3.5" height="32" rx="1.75" fill="${ui.focus}"/>` +
    text(fonts.regular, "Why does checkout.spec.ts flake on CI?", 664, 147, 13.5, p.ink) +
    text(fonts.regular, "Waits a fixed 500 ms for the payment mock.", 664, 184, 13.5, p.muted) +
    // Floating ocboom boom menu, clipped cleanly to its rounded frame.
    `<g clip-path="url(#popup-clip)">` +
    `<rect x="646" y="210" width="546" height="214" fill="${ui.popup}"/>` +
    modeRow(210, "clarify", "Clarify & structure", "Clean up draft, exact scope", undefined, false) +
    modeRow(254, "deeper", "Deeper, not bigger", "Raw sources & proof", "@felixrieseberg", true) +
    modeRow(298, "unreal", "Unreal, yet provable", "10x-100x leaps & tests", "@poteto", false) +
    modeRow(342, "rage", "Get back to work", "Rage-boss & swarms", "@xQc", false) +
    `<line x1="646" y1="386" x2="1192" y2="386" stroke="${p.border}"/>` +
    `<rect x="646" y="386" width="4" height="38" fill="${p.border}"/>` +
    text(fonts.bold, "enter", 662, 410, 12, p.ink) +
    text(fonts.regular, "optimize", 706, 410, 12, p.muted) +
    text(fonts.bold, "esc", 782, 410, 12, p.ink) +
    text(fonts.regular, "close", 812, 410, 12, p.muted) +
    text(fonts.regular, "2/4", 1152, 410, 12, p.muted) +
    "</g>" +
    `<rect x="646" y="210" width="546" height="214" rx="8" fill="none" stroke="${p.border}"/>` +
    // Composer box below the popup.
    `<g clip-path="url(#composer-clip)">` +
    `<rect x="646" y="438" width="546" height="86" fill="${ui.composer}"/>` +
    `<rect x="646" y="438" width="4" height="86" fill="${ui.focus}"/>` +
    text(fonts.regular, "fix the flaky checkout test, the sleep", 668, 470, 13.5, p.ink) +
    text(fonts.regular, draftLine2, 668, 496, 13.5, p.ink) +
    text(fonts.bold, "boom", boomX, 496, 13.5, p.accent) +
    `<rect x="${round(boomEndX + 3)}" y="483" width="7.5" height="16" rx="1.5" fill="${p.accent}"/>` +
    "</g>" +
    `<rect x="646" y="438" width="546" height="86" rx="8" fill="none" stroke="${p.border}"/>` +
    // Reassurance strip inside terminal footer.
    text(fonts.regular, "Preview dialog opens first · never auto-sent · @file kept", 648, 558, 12.5, p.muted)
  )
}

function svg(name: string, width: number, height: number, title: string, body: string) {
  const escaped = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  return {
    name,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title"><title id="title">${escaped}</title>${body}</svg>\n`,
  }
}

function text(face: opentype.Font, value: string, x: number, y: number, size: number, fill: string) {
  for (const ch of value) assert.ok(face.charToGlyphIndex(ch) > 0, `Missing glyph in brand font: ${JSON.stringify(ch)}`)
  return `<path fill="${fill}" d="${face.getPath(value, x, y, size).toPathData(1)}"/>`
}

function png(source: string, width: number) {
  return new Resvg(source, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: false } })
    .render()
    .asPng()
}

async function font(weight: number) {
  return opentype.parse(
    await Bun.file(
      path.join(
        import.meta.dir,
        `../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${weight}-normal.woff`,
      ),
    ).arrayBuffer(),
  )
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
      [p.muted, p.bg, 4.5] as const,
      [p.muted, p.surface, 4.5] as const,
      [p.attr, p.bg, 7] as const,
      [p.accent, p.bg, 4.5] as const,
      [p.accent, p.surface, 4.5] as const,
      ...Object.values(p.modes).map((color) => [color, p.bg, 4.5] as const),
    ]),
    ...[tile.light, tile.dark].flatMap((fill) => [
      [tile.ink, fill, 7] as const,
      [tile.accent, fill, 4.5] as const,
      [tile.ghost, fill, 3] as const,
    ]),
    [palette.dark.ink, ui.popup, 7] as const,
    [palette.dark.ink, ui.selected, 7] as const,
    [palette.dark.muted, ui.popup, 4.5] as const,
    [palette.dark.muted, ui.selected, 4.5] as const,
    [ui.focus, ui.selected, 4.5] as const,
    [palette.dark.modes.deeper, ui.selected, 4.5] as const,
    [palette.dark.modes.unreal, ui.popup, 4.5] as const,
    [palette.dark.modes.rage, ui.popup, 4.5] as const,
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
  return 0.2126 * r! + 0.7152 * g! + 0.722 * b!
}

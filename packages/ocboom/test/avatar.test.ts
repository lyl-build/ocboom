import { describe, expect, test } from "bun:test"
import type { TerminalCapabilities } from "@opentui/core"
import { avatarBytes, flattenRgba, supportsGraphics } from "../src/avatar"
import { decodePng } from "../script/png"

function caps(overrides: Partial<TerminalCapabilities> = {}): TerminalCapabilities {
  return {
    kitty_keyboard: false,
    kitty_graphics: false,
    rgb: true,
    ansi256: true,
    unicode: "unicode",
    sixel: false,
    focus_tracking: false,
    sync: false,
    bracketed_paste: true,
    hyperlinks: false,
    osc52: false,
    osc52_support: "unknown",
    notifications: false,
    explicit_cursor_positioning: false,
    explicit_width: false,
    scaled_text: false,
    sgr_pixels: false,
    color_scheme_updates: false,
    remote: false,
    program_status: false,
    multiplexer: "none",
    terminal: { name: "test", version: "1", from_xtversion: false },
    ...overrides,
  }
}

describe("supportsGraphics", () => {
  test("enables inline portraits only for real pixel graphics protocols", () => {
    expect(supportsGraphics({ capabilities: null, resolution: null })).toBe(false)
    expect(supportsGraphics({ capabilities: caps(), resolution: { width: 1000, height: 600 } })).toBe(false)
    expect(supportsGraphics({ capabilities: caps({ kitty_graphics: true }), resolution: null })).toBe(true)
    expect(
      supportsGraphics({
        capabilities: caps({ kitty_graphics: true, multiplexer: "tmux" }),
        resolution: { width: 1000, height: 600 },
      }),
    ).toBe(false)
    expect(supportsGraphics({ capabilities: caps({ sixel: true }), resolution: null })).toBe(false)
    expect(
      supportsGraphics({ capabilities: caps({ sixel: true }), resolution: { width: 1000, height: 600 } }),
    ).toBe(true)
    expect(
      supportsGraphics({
        capabilities: caps({ kitty_graphics: true, image_protocol: "blocks" }),
        resolution: { width: 1000, height: 600 },
      }),
    ).toBe(false)
  })
})

describe("avatarBytes", () => {
  test("decodes valid 88x88 RGBA PNGs for every optimize mode and flattens alpha onto surface colors", () => {
    for (const mode of ["clarify", "deeper", "ambitious", "rage"] as const) {
      const bytes = avatarBytes(mode)
      expect(avatarBytes(mode)).toBe(bytes)
      const image = decodePng(bytes)
      expect(image.width).toBe(88)
      expect(image.height).toBe(88)
      expect(image.data.length).toBe(88 * 88 * 4)
      const flattened = flattenRgba(image.data, 20, 20, 20)
      expect(Array.from(flattened.slice(0, 4))).toEqual([20, 20, 20, 255])
    }
  })
})

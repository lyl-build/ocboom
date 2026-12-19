import { NativeImage, resolveImageRenderProtocol, type CliRenderer, type RGBA } from "@opentui/core"
import { AVATAR_PNG_BASE64 } from "./avatar-data"
import type { OptimizeMode } from "./optimize"

type RawPixels = { width: number; height: number; data: Uint8Array }

const decodedBytes = new Map<OptimizeMode, Uint8Array>()
const decodedRaw = new Map<OptimizeMode, RawPixels>()
const compositedImages = new WeakMap<object, Map<string, NativeImage>>()

// Only show inline portraits when the terminal supports a real pixel graphics protocol (Kitty or Sixel).
// Half-block fallbacks (`blocks`) turn circular portraits into illegible low-res mosaics.
export function supportsGraphics(renderer: Pick<CliRenderer, "capabilities" | "resolution">) {
  return resolveImageRenderProtocol("auto", renderer.capabilities, renderer.resolution !== null) !== "blocks"
}

export function avatarBytes(mode: OptimizeMode) {
  const cached = decodedBytes.get(mode)
  if (cached) return cached
  const bytes = new Uint8Array(Buffer.from(AVATAR_PNG_BASE64[mode], "base64"))
  decodedBytes.set(mode, bytes)
  return bytes
}

// Kitty/Sixel terminals composite PNG alpha against the terminal's own default background instead of the
// underlying SGR cell background. Pre-compositing onto the active OpenCode surface removes the square halo
// on every dark, light, or custom theme.
export function avatarImage(renderer: CliRenderer, mode: OptimizeMode, background: RGBA) {
  const [bgR, bgG, bgB] = background.toInts()
  const key = `${mode}:${bgR},${bgG},${bgB}`
  const owner = renderer.nativeScene.resourceContext
  const bucket = compositedImages.get(owner) ?? new Map<string, NativeImage>()
  if (!compositedImages.has(owner)) compositedImages.set(owner, bucket)
  const cached = bucket.get(key)
  if (cached) return cached
  const raw = rawPixels(mode)
  const flattened = flattenRgba(raw.data, bgR, bgG, bgB)
  const image = NativeImage.fromRgba(flattened, raw.width, raw.height, undefined, { owner })
  bucket.set(key, image)
  return image
}

export function flattenRgba(source: Uint8Array, bgR: number, bgG: number, bgB: number) {
  const out = new Uint8Array(source.length)
  for (let i = 0; i < source.length; i += 4) {
    const alpha = source[i + 3]
    if (alpha === 255) {
      out[i] = source[i]
      out[i + 1] = source[i + 1]
      out[i + 2] = source[i + 2]
      out[i + 3] = 255
      continue
    }
    if (alpha === 0) {
      out[i] = bgR
      out[i + 1] = bgG
      out[i + 2] = bgB
      out[i + 3] = 255
      continue
    }
    const inv = 255 - alpha
    out[i] = Math.round((source[i] * alpha + bgR * inv) / 255)
    out[i + 1] = Math.round((source[i + 1] * alpha + bgG * inv) / 255)
    out[i + 2] = Math.round((source[i + 2] * alpha + bgB * inv) / 255)
    out[i + 3] = 255
  }
  return out
}

function rawPixels(mode: OptimizeMode): RawPixels {
  const cached = decodedRaw.get(mode)
  if (cached) return cached
  const source = NativeImage.decode(avatarBytes(mode))
  const owned = source.takeRaw()
  const raw = { width: owned.width, height: owned.height, data: new Uint8Array(owned.data) }
  owned.dispose()
  source.dispose()
  decodedRaw.set(mode, raw)
  return raw
}

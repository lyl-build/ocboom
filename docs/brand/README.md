# ocboom brand assets

[← Back to README](../../README.md) · **English** · [简体中文](#ocboom-品牌素材)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="lockup-dark.svg">
    <img src="lockup-light.svg" width="560" alt="ocboom — Lazy typing. Lethal prompts.">
  </picture>
</p>

The mark captures the exact moment a lazy keystroke turns into a real prompt: a Paper terminal chevron (`›`), an electric-amber boom spark (`✦`), and a quiet ghost glint echoing beside it.

Every generated file in this directory—plus [`packages/ocboom/src/avatar-data.ts`](../../packages/ocboom/src/avatar-data.ts)—is built by [`packages/ocboom/script/brand.ts`](../../packages/ocboom/script/brand.ts) from the four original hand-drawn persona master illustrations in `docs/brand/personas/` and bundled JetBrains Mono / Noto Sans SC font outlines. Do not edit generated outputs by hand: change the script or masters and run `bun run brand` from `packages/ocboom`. CI runs `bun script/brand.ts --check` and fails if a committed file differs from the generator output.

## Visual showcase

### Mark, wordmark & avatar

<table width="100%">
  <thead>
    <tr>
      <th align="center" width="28%">Icon</th>
      <th align="center" width="44%">Wordmark</th>
      <th align="center" width="28%">Avatar (GitHub / npm)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="icon-dark.svg">
          <img src="icon-light.svg" width="64" height="64" alt="ocboom icon">
        </picture>
      </td>
      <td align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="wordmark-dark.svg">
          <img src="wordmark-light.svg" height="44" alt="ocboom wordmark">
        </picture>
      </td>
      <td align="center">
        <img src="avatar.png" width="64" height="64" alt="ocboom full-bleed avatar">
      </td>
    </tr>
  </tbody>
</table>

### Persona avatars (cool-to-hot escalation)

The four circular portraits progress from cool slate to redline crimson—rendered with top-lit metallic bezels over a dark contrast halo so every portrait stays crisp on both light and dark pages and inside Kitty/Sixel terminals:

<table width="100%">
  <thead>
    <tr>
      <th align="center" valign="top" width="25%">
        <img src="avatar-clarify.png" width="96" alt="Clarify &amp; structure avatar"><br>
        01 · Clarify &amp; structure<br>
        <sub><code>#9FB0C8</code> · <code>ocboom</code></sub>
      </th>
      <th align="center" valign="top" width="25%">
        <img src="avatar-deeper.png" width="96" alt="Deeper, not bigger avatar"><br>
        02 · Deeper, not bigger<br>
        <sub><code>#6EA2F7</code> · <code>@felixrieseberg</code></sub>
      </th>
      <th align="center" valign="top" width="25%">
        <img src="avatar-delusional.png" width="96" alt="A little delusional avatar"><br>
        03 · A little delusional<br>
        <sub><code>#EBA93E</code> · <code>@poteto</code></sub>
      </th>
      <th align="center" valign="top" width="25%">
        <img src="avatar-swarm.png" width="96" alt="Swarm it! Zerg it! avatar"><br>
        04 · Swarm it! Zerg it!<br>
        <sub><code>#E85D66</code> · <code>@xQc</code></sub>
      </th>
    </tr>
  </thead>
</table>

### Social preview (`1280 × 640`)

Upload [`social.png`](social.png) under the repository's **Settings → Social preview**. It pairs the two-tone headline, `DRAFT + BOOM` composer trigger, and install bar with the 2×2 persona card grid:

<p align="center">
  <img src="social.png" width="720" alt="ocboom GitHub social preview card showing Lazy typing. Lethal prompts., the boom composer box, install command, and four persona cards.">
</p>

## Choose an asset

“Light” assets are for light backgrounds; “dark” assets are for dark backgrounds. SVGs are transparent except the full-bleed `avatar` and `social` card. All lettering is outlined, so no font installation is required.

| Use | Files |
| --- | --- |
| English README lockup | [Light](lockup-light.svg) · [Dark](lockup-dark.svg) |
| Simplified Chinese README lockup (`少打字，写好词。`) | [Light](lockup-zh-light.svg) · [Dark](lockup-zh-dark.svg) |
| Persona Bento cards (EN), 692 × 304 (2× Retina) PNG | [Clarify light](card-clarify-light.png) / [dark](card-clarify-dark.png) · [Deeper light](card-deeper-light.png) / [dark](card-deeper-dark.png) · [Delusional light](card-delusional-light.png) / [dark](card-delusional-dark.png) · [Swarm light](card-swarm-light.png) / [dark](card-swarm-dark.png) |
| Persona Bento cards (ZH), 692 × 304 (2× Retina) PNG | [Clarify light](card-clarify-zh-light.png) / [dark](card-clarify-zh-dark.png) · [Deeper light](card-deeper-zh-light.png) / [dark](card-deeper-zh-dark.png) · [Delusional light](card-delusional-zh-light.png) / [dark](card-delusional-zh-dark.png) · [Swarm light](card-swarm-zh-light.png) / [dark](card-swarm-zh-dark.png) |
| Persona circular avatars, 256 × 256 transparent PNG | [Clarify](avatar-clarify.png) · [Deeper](avatar-deeper.png) · [Delusional](avatar-delusional.png) · [Swarm](avatar-swarm.png) |
| Wordmark | [Light](wordmark-light.svg) · [Dark](wordmark-dark.svg) · [Black](wordmark-mono-black.svg) · [White](wordmark-mono-white.svg) |
| Icon | [Light](icon-light.svg) · [Dark](icon-dark.svg) · [Black](icon-mono-black.svg) · [White](icon-mono-white.svg) |
| Icon, 512 × 512 transparent PNG | [Light](icon-light.png) · [Dark](icon-dark.png) |
| Avatar, 512 × 512 full-bleed PNG (GitHub, npm) | [PNG](avatar.png) · [SVG](avatar.svg) |
| Social preview, 1280 × 640 | [PNG](social.png) · [SVG](social.svg) |

## Names and copy

- Display name, wordmark, directory and command ids: **`ocboom`** (pure lowercase in JetBrains Mono Bold for the wordmark, and lowercase `ocboom` in running text). npm package: `@ocboom/opencode`.
- English tagline: **Lazy typing. Lethal prompts.** (two-tone: Paper/Ink + Electric Amber/Burnt Ember).
- Chinese tagline: **少打字，写好词。** (two-tone: Paper/Ink + Electric Amber/Burnt Ember).
- English descriptor: **Chat autocomplete, prompt library & boom rewrites for OpenCode.**
- Chinese descriptor: **OpenCode 终端对话补全、提示词库与 boom 草稿重写。**

Write like a sharp developer talking to another developer: concrete triggers (`3 chars`, `Ctrl+S`, `boom`, `Enter`), honest data boundaries, zero SaaS or marketing fluff. Suggestions come from the current conversation and saved prompts; rewrites run on the active OpenCode model and always open in a preview dialog before anything is sent.

Inside OpenCode, the name **ocboom** appears only as the command-palette group, the `ocboom · ` prefix of dialog titles and the title of notifications. Dialogs follow the active OpenCode theme; on wide terminals supporting Kitty or Sixel pixel graphics, the `boom` mode picker and rewrite preview dialog progressively display the active mode's circular persona avatar pre-composited onto the active dialog surface (falling back cleanly to text/emoji elsewhere).

## Color

| Role | Light background | Dark background |
| --- | --- | --- |
| Background | `#F6F5F1` Paper | `#0B0E14` Obsidian |
| Surface | `#ECEAE2` Warm Stone | `#141923` Lifted Ink |
| Border | `#D5D1C5` | `#263042` |
| Primary text | `#0E1116` | `#F6F5F1` |
| Secondary text | `#525866` | `#94A0B4` |
| Attribution (`@handle`) | `#2D3340` | `#C6D0E2` |
| Spark / cursor accent | `#B83B0A` Burnt Ember | `#F5A524` Electric Amber |
| Mode spectrum (01 → 04) | `#475569` · `#1D4ED8` · `#9A4A08` · `#BE123C` | `#9FB0C8` · `#6EA2F7` · `#EBA93E` · `#E85D66` |

The icon tile keeps its own dark palette on every background: `#0E1116` (light backgrounds) or `#161B24` with a `#2D3648` edge (dark backgrounds), with `#F6F5F1` chevron, `#F5A524` boom spark and `#8C96A8` ghost glint.

The generator enforces WCAG contrast on every pair: primary text ≥ 7:1, secondary text and accents ≥ 4.5:1, and the ghost glint ≥ 3:1 against its background.

## Type and geometry

- Typefaces: [JetBrains Mono](https://www.jetbrains.com/lp/mono/) and [Noto Sans SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC) (SIL Open Font License 1.1)—Bold for the wordmark, taglines, labels and `boom` trigger; Regular for descriptors and supporting lines.
- The mark sits on a 64-unit grid: a 60-unit tile with 15-unit corner radius, a 6.2-unit rounded chevron (`›`), a 13.5-unit four-point amber boom spark (`✦`), and a 4.4-unit ghost glint at upper right.
- Clear space: at least one quarter of the mark's height on every side. Minimum sizes: icon **16 px**, wordmark **96 px** wide.

## Don't

Stretch, rotate or recolor the mark; reorder the chevron and spark; add gradients, glow or drop shadows to the mark; place the lockup on busy screenshots; retype the wordmark in another font; imply endorsement by credited community creators.

Assets use the project's [MIT license](../../LICENSE). Font outlines are used under the SIL OFL 1.1 (see [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)).

---

## ocboom 品牌素材

[← 返回 README](../../README.zh-CN.md) · [English](#ocboom-brand-assets) · **简体中文**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="lockup-zh-dark.svg">
    <img src="lockup-zh-light.svg" width="560" alt="ocboom — 少打字，写好词。">
  </picture>
</p>

标志把“少敲几个字，补出完整提示词”浓缩成一个图形：纸白终端提示符 `›`、琥珀色 `boom` 星芒 `✦`，以及右上方轻盈呼应的幽灵微光。

本目录下的所有生成文件（以及终端内嵌头像数据 [`packages/ocboom/src/avatar-data.ts`](../../packages/ocboom/src/avatar-data.ts)）均由 [`packages/ocboom/script/brand.ts`](../../packages/ocboom/script/brand.ts) 基于 `docs/brand/personas/` 中的四张原创角色插画底图以及内置 JetBrains Mono / Noto Sans SC 字体轮廓生成，请勿手动编辑输出文件。修改后在 `packages/ocboom` 下运行 `bun run brand`；CI 会运行 `bun script/brand.ts --check` 进行一致性校验。

### 名称与文案

- 展示名称、字标、目录与命令 id 统一使用纯小写 **`ocboom`**（字标采用 JetBrains Mono Bold）；npm 包名为 `@ocboom/opencode`。
- 英文标语：**Lazy typing. Lethal prompts.**（双色对比：纸白/墨黑 + 琥珀/赤褐）。
- 中文标语：**少打字，写好词。**（双色对比：纸白/墨黑 + 琥珀/赤褐）。
- 中文副标：**OpenCode 终端对话补全、提示词库与 boom 草稿重写。**

文案保持工程师对工程师的利落口吻：直接说清触发方式（`2–3字`、`Ctrl+S`、`boom`、`Enter`）、数据去向与真实边界，拒绝营销号与浮夸形容词。四枚角色头像沿冷至热金属色阶（`01 #9FB0C8` → `02 #6EA2F7` → `03 #EBA93E` → `04 #E85D66`）排布，均为原创手绘编辑部插画，致敬公开提示词方法论与社区热梗，不代表任何官方背书。

在 OpenCode 内，**ocboom** 名称只出现在命令面板分组、对话框标题前缀 `ocboom · ` 和通知标题中。对话框始终遵循当前 OpenCode 主题；在支持 Kitty 或 Sixel 真像素图形协议的宽屏终端里，`boom` 模式菜单与重写预览弹窗会渐进增强展示当前模式的圆形手绘头像（底色实时融合当前弹窗表面，在其余终端和窄屏中无损保持纯文本/Emoji 界面）。

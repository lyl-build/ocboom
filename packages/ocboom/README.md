<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-dark.svg">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-light.svg" width="720" alt="ocboom — Lazy typing. Lethal prompts. Chat autocomplete, prompt library &amp; boom rewrites for OpenCode.">
  </picture>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/v/@ocboom/opencode?style=flat-square&label=npm&labelColor=141923&color=B83B0A" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/dm/@ocboom/opencode?style=flat-square&label=downloads&labelColor=141923&color=334155" alt="npm downloads"></a>
  <a href="https://github.com/lyl-build/ocboom/actions/workflows/check.yml"><img src="https://img.shields.io/github/actions/workflow/status/lyl-build/ocboom/check.yml?branch=main&style=flat-square&label=check&labelColor=141923" alt="Check"></a>
  <img src="https://img.shields.io/badge/OpenCode-%E2%89%A5%202.3-2563EB?style=flat-square&labelColor=141923" alt="OpenCode 2.3 or later">
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/LICENSE"><img src="https://img.shields.io/badge/license-MIT-475569?style=flat-square&labelColor=141923" alt="MIT license"></a>
</p>

<p align="center"><b>English</b> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/README.zh-CN.md">简体中文</a></p>

<p align="center">
  <a href="#one-word-boom-four-prompting-styles"><code>boom</code> styles</a> · <a href="#see-it-in-opencode">Demo</a> · <a href="#features">Features</a> · <a href="#why-ocboom">Why ocboom</a> · <a href="#keys">Keys</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/usage.md">Usage details</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/CHANGELOG.md">Changelog</a>
</p>

**ocboom** is an OpenCode TUI plugin for the parts of prompting you'd rather not type twice. Pull inline paths, symbols, code lines, tables, or saved prompts into your draft with a few keystrokes—or append `boom` to turn a rough draft into four distinct prompting styles using your active model. Nothing is auto-selected or auto-sent; `Enter` still sends.

```sh
opencode plugin add @ocboom/opencode
```

<p><sub>Requires <b>OpenCode 2.3.0+</b> · Uses your active OpenCode model · Zero extra API keys · <a href="#compatibility">Update, uninstall &amp; offline install</a></sub></p>

---

## One word (`boom`), four prompting styles

Write the messy version first, append `boom` after a space or newline, and pick a style—or flip between all four inside the preview dialog with <kbd>Tab</kbd> (cached per dialog, zero re-billing):

<table width="100%">
  <thead>
    <tr>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-clarify.png" width="108" alt="Clarify &amp; structure avatar"><br>
        ✨ Clarify &amp; structure<br>
        <sub><code>ocboom</code></sub>
      </th>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-deeper.png" width="108" alt="Deeper, not bigger avatar"><br>
        🔬 Deeper, not bigger<br>
        <sub>Inspired by <a href="https://x.com/felixrieseberg"><code>@felixrieseberg</code></a></sub>
      </th>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-delusional.png" width="108" alt="A little delusional avatar"><br>
        🚀 A little delusional<br>
        <sub>Inspired by <a href="https://x.com/poteto"><code>@poteto</code></a> (Lauren Tan)</sub>
      </th>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-swarm.png" width="108" alt="Swarm it! Zerg it! avatar"><br>
        🤬 Swarm it! Zerg it!<br>
        <sub>Inspired by <a href="https://x.com/xQc"><code>@xQc</code></a> <em>(for fun)</em></sub>
      </th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top" align="left">
        <p><em>“Clean up the draft, keep exact scope.”</em></p>
        <p>Strips rambling and repetition into a clear, ready-to-send prompt without expanding scope or inventing details.</p>
      </td>
      <td valign="top" align="left">
        <p><em>“I want a deeper version of this task, not a bigger one.”</em></p>
        <p>Anthropic engineer framework: pushes for primary sources, real local diagnostics, and independent verification instead of surface summaries.</p>
      </td>
      <td valign="top" align="left">
        <p><em>“Your prompts should feel a little delusional.”</em></p>
        <p>Breaks timid local patches with 100× leaps, first-principles cuts, property tests, and uncheatable mechanical proof.</p>
      </td>
      <td valign="top" align="left">
        <p><em>“Don't just swarm it—zerg it. Make no mistakes.”</em></p>
        <p>xQc live-stream AI-CEO cadence: bans clarifying questions and bad band-aids, unleashes 10× parallel subagents, and demands live playtest proof.</p>
      </td>
    </tr>
  </tbody>
</table>

<sub>Original hand-drawn editorial illustrations inspired by public prompting frameworks and community memes; not affiliated with or endorsed by the credited creators.</sub>

### Same one-line draft, four very different prompts

Starting from one messy vibecoding draft (think Pieter Levels' browser multiplayer flight sim, `fly.pieter.com`):

```text
my browser flight sim drops to 12 fps when 30 planes dogfight and missiles desync, fix rendering and netcode without breaking hit detection boom
```

<details>
<summary><b>Compare all 4 rewritten prompts (2×2 side-by-side)</b></summary>

<br>

<table width="100%">
  <tbody>
    <tr>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-clarify.png" width="24" align="absmiddle" alt=""> <b>01 · ✨ Clarify &amp; structure</b> <sub><code>ocboom</code></sub></p>
        <p>Fix two issues in the browser flight simulator without regressing missile hit detection:</p>
        <ul>
          <li><strong>Rendering performance:</strong> Frame rate drops to ~12 fps when ~30 planes are dogfighting. Identify and resolve the render-loop bottleneck.</li>
          <li><strong>Multiplayer netcode:</strong> Missiles desync between clients during dogfights. Fix state synchronization so missile trajectories stay consistent.</li>
          <li><strong>Constraint:</strong> Existing missile hit detection accuracy and semantics must remain intact.</li>
        </ul>
      </td>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-deeper.png" width="24" align="absmiddle" alt=""> <b>02 · 🔬 Deeper, not bigger</b> <sub><code>@felixrieseberg</code></sub></p>
        <p>Our browser flight simulator drops to 12 fps with ~30 planes dogfighting and missiles desync across clients. Diagnose and fix both without breaking missile hit detection—work from primary sources and measurements:</p>
        <ol>
          <li><strong>Inspect the real code first.</strong> Read the render loop, scene/mesh lifecycle, WebSocket tick handler, and hit-detection code in this repo (plus <code>package.json</code> / lockfile so we only use installed libs). If you cannot run a local match, state what is missing instead of guessing.</li>
          <li><strong>Profile before editing.</strong> Spawn a 30-bot dogfight fixture (keep temporary harnesses out of git) and record a DevTools Performance + Memory trace: frame time p95, draw calls per frame, per-frame allocations/GC pauses, and WebSocket tick jitter with exact <code>file:line</code> citations.</li>
          <li><strong>Implement minimal, evidence-backed fixes</strong> (e.g., instanced meshes, pooled vectors, client interpolation / authoritative tick reconciliation). Prototype if two designs compete and pick by measurement; no unrelated refactors.</li>
          <li><strong>Prove with outside checks.</strong> Compare before/after 30-bot traces (steady frame budget, bounded draw calls) and run deterministic hit-detection regression tests covering moving targets and high-latency ticks.</li>
        </ol>
      </td>
    </tr>
    <tr>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-delusional.png" width="24" align="absmiddle" alt=""> <b>03 · 🚀 A little delusional</b> <sub><code>@poteto</code></sub></p>
        <p>Push this browser flight sim from 12 fps at 30 planes to 500 planes dogfighting in one tab at a locked 60 fps, with deterministic, zero-desync missile hitreg.</p>
        <p>Delete every per-plane draw call and every per-frame heap allocation in the hot loop; move rendering to GPU instancing and reconcile missile paths against authoritative ticks so lag never invents phantom hits or misses.</p>
        <p>Prove it: run a 500-bot dogfight stress benchmark showing frame times under 16 ms with zero GC stalls, plus property tests verifying identical missile hit detection across jittered client latencies.</p>
      </td>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-swarm.png" width="24" align="absmiddle" alt=""> <b>04 · 🤬 Swarm it! Zerg it!</b> <sub><code>@xQc</code></sub></p>
        <p>30 planes dogfighting and it's 12 fps? Missiles aren't even syncing? That's literally unplayable. Stop thinking and start doing, man—my job is to write a slop prompt, your job is to execute. Don't worry about the tokens—don't just swarm it, ZERG it. Open up a bunch of subagents and start macrotasking this hard: zerg the rendering lag, zerg the netcode desync, and do NOT break missile hit detection.</p>
        <p>If whatever's in there right now is janky trash, rip it out and rebuild it clean. Actually boot it up with 30 planes and test it live before you say a word—no “theoretically fixed” slop. Everybody mega cook, make no mistakes, and get back to work before I get really mad.</p>
      </td>
    </tr>
  </tbody>
</table>

</details>

Every rewrite opens in a preview dialog—never auto-sent—where you can switch modes (<kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd>), regenerate (<kbd>R</kbd>), replace your draft (<kbd>Enter</kbd>), edit inline (<kbd>Ctrl</kbd>+<kbd>E</kbd>, then <kbd>Ctrl</kbd>+<kbd>R</kbd>), save to your library without closing (<kbd>Ctrl</kbd>+<kbd>S</kbd>), or discard (<kbd>Esc</kbd>).

---

## See it in OpenCode

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-en-framed.png">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/demo-en.png" width="790" alt="ocboom demo in OpenCode: triggering the four-mode boom rewrite menu, switching and previewing a rewrite in the modal dialog, completing file:line paths from the conversation, and inserting a saved prompt.">
  </picture>
</p>

After installing and restarting OpenCode, try either flow right away:

1. **Rewrite with `boom`:** finish a rough draft with a space and `boom`, press <kbd>↓</kbd> and <kbd>Enter</kbd>, compare styles with <kbd>Tab</kbd> or re-roll with <kbd>R</kbd>, then press <kbd>Enter</kbd> to replace your draft.
2. **Autocomplete & save:** type 3 English letters, 2 Chinese characters, or a path/symbol token (`src/images/st`, `streamDish`), press <kbd>↓</kbd>, then <kbd>Enter</kbd> to insert—or <kbd>Ctrl</kbd>+<kbd>S</kbd> to save it for later.

---

## Features

### ✨ Rewrite & compare drafts with `boom`

Append `boom` after whitespace—or trigger any mode from Command palette → **ocboom**—to inspect rewrites before replacing your draft. On terminals with Kitty or Sixel pixel graphics (such as Kitty, Ghostty, WezTerm, or Foot), each mode renders its inline portrait right beside the picker and preview header; press <kbd>Tab</kbd> in the top bar to switch styles on the same draft without re-running cached modes.

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-en-framed.png" width="790" alt="ocboom boom rewrite menu showing the four modes with inline @poteto portrait on a flight-sim lag draft"><br>
  <sub>Four-mode <code>boom</code> picker with aligned handles and live inline portrait on Kitty/Sixel terminals.</sub>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-preview-en-framed.png" width="790" alt="ocboom rewrite preview dialog with top mode tab bar, cached Delusional dot, inline @xQc portrait, and spoken-rant swarm rewrite"><br>
  <sub>Preview dialog: top mode tabs with cached indicator (<code>·</code>), active mode banner, inline portrait, and <code>R</code> to regenerate.</sub>
</p>

### 💬 Complete paths, symbols & prose from the conversation

Skip scrolling back to highlight `src/images/streamDish.ts:42` during a debug slog (like shipping a MenuGen-style OCR + Stripe app). Inline `` `code` `` spans, long code-block lines, and Markdown table cells are indexed as crisp atomic candidates—so `src/images/st` or `parseMenu.` completes cleanly without dragging the rest of the sentence along. Works across every page of the current session, handles space-free mid-sentence Chinese, and chains consecutive completions with no post-insert cooldown.

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/conversation-en-framed.png" width="790" alt="ocboom completing file:line locations directly from an assistant MenuGen bottleneck table">
</p>

### ⭐ Save recurring prompts, reuse them by typing

Keep the instructions you reuse on every build—like a Karpathy-style `autoresearch` benchmark loop, headless smoke tests, or a pre-ship checklist—in your local library without maintaining titles, tags, or folders. Type a few characters later to insert the full text, or press <kbd>Ctrl</kbd>+<kbd>S</kbd> on any selected suggestion to save it straight into the library.

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/library-en-framed.png" width="790" alt="ocboom suggesting saved autoresearch and pre-ship verification prompts with folded previews">
</p>

---

## Why ocboom

- **`Enter` still sends.** Suggestions stay unselected until you press <kbd>↑</kbd>/<kbd>↓</kbd>, and every `boom` rewrite opens in a preview dialog—never auto-sent.
- **Built for real coding transcripts.** Atomic inline code spans, compound paths (`src/images/st`), member calls (`parseMenu.`), long code lines, tables, and mid-sentence Chinese match cleanly without trailing prose or no-op replacements.
- **Runs on your active OpenCode model.** Calls OpenCode's native `session.generate` (or its selected-model text generation on Home) with zero extra API keys and nothing added to chat history.
- **Preserves native attachments & undo.** Replacing a draft keeps `@file` and image attachment marks intact, expands collapsed pasted blocks cleanly, and remains reversible with native undo (1 step for insert, 2 for replace).
- **Clear data boundary.** Saved prompts stay in your local OpenCode configuration. `boom` sends your draft and session context to your active model, just like a regular message.

## Keys

Type **3 English letters**, **2 Chinese characters**, or a **path/symbol token** for suggestions, or append `boom` after whitespace to rewrite a draft.
💬 conversation fragment · ⭐ full saved prompt · ✨ / 🔬 / 🚀 / 🤬 rewrite preview.

| Context | Action | Shortcut |
| --- | --- | --- |
| **Menu** | Select and insert / run | <kbd>↑</kbd>/<kbd>↓</kbd>, then <kbd>Enter</kbd> |
| **Menu** | Save the selected suggestion | <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| **Menu** | Close suggestions (3s pause) / toggle manually | <kbd>Esc</kbd> / <kbd>F12</kbd> |
| **`boom`** | Rewrite rough draft | Append `boom` (or Command palette → **ocboom**) |
| **Preview** | Switch mode / regenerate | <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> (<kbd>←</kbd>/<kbd>→</kbd>) · <kbd>R</kbd> |
| **Preview** | Replace draft (or retry on error) / discard | <kbd>Enter</kbd> / <kbd>Esc</kbd> |
| **Preview** | Edit inline / save without closing | <kbd>Ctrl</kbd>+<kbd>E</kbd> (<kbd>Ctrl</kbd>+<kbd>R</kbd> to apply) · <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| **Library** | Save current draft | Command palette → **ocboom** → **Save current prompt**, then <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| **Library** | Browse & insert saved prompts | Command palette → **ocboom** → **Open prompt library**, then <kbd>Ctrl</kbd>+<kbd>R</kbd> |

The menu shows up to eight rows, with up to three preview rows per match. Conversation suggestions search all completed user and assistant messages in the current session, updating as history pages load.

## Compatibility

| | Supported |
| --- | --- |
| OpenCode | 2.3.0 or later (TUI only) |
| OpenTUI | 0.8.4 or later |
| Tested on | Windows x64 (Windows Terminal) and Ubuntu 24.04 x64 (X11) |

macOS is expected to work but has not been validated. See [VALIDATION.md](https://github.com/lyl-build/ocboom/blob/v0.4.1/VALIDATION.md) for test coverage and known limitations.

<details>
<summary><b>Update or uninstall</b></summary>

`opencode plugin list` shows installed plugins, `opencode plugin update` upgrades to the latest release, and `opencode plugin remove @ocboom/opencode` uninstalls.

</details>

<details>
<summary><b>Offline or from source</b></summary>

Installing the package with npm alone does not register the plugin—OpenCode never scans `node_modules`. For an offline or source install, build with Bun 1.4.3 from the repository root:

```sh
bun install --frozen-lockfile
cd packages/ocboom
bun run build
```

Run `npm pack @ocboom/opencode` instead to get `ocboom-opencode-0.4.1.tgz` with the same plugin—extract it and skip the build.

From the plugin directory (`packages/ocboom`, `node_modules/@ocboom/opencode`, or the extracted `package`), generate its configuration:

```sh
bun -e "console.log(JSON.stringify({plugins:[require('node:url').pathToFileURL(process.cwd()).href]},null,2))"
```

Add the file URL to `plugins` in your OpenCode configuration environment's `cli.json`, keeping existing entries. Use the **package directory**, not `dist/tui.js`, then restart OpenCode. Remove the entry to disable ocboom.

</details>

---

<p align="center">
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/usage.md">Usage details</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/CHANGELOG.md">Changelog</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/CONTRIBUTING.md">Contributing</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/VALIDATION.md">Tests and limitations</a><br>
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/brand/README.md">Brand assets</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/LICENSE">MIT License</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/THIRD_PARTY_NOTICES.md">Third-party notices</a>
</p>

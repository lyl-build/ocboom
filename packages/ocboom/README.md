<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/lockup-dark.svg">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/lockup-light.svg" width="560" alt="ocboom — Lazy typing. Lethal prompts.">
  </picture>
</p>

<p align="center">
  <b>English</b> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/README.zh-CN.md">简体中文</a> &nbsp;·&nbsp;
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><code>@ocboom/opencode</code></a> &nbsp;·&nbsp;
  OpenCode 2.3+ &nbsp;·&nbsp;
  <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/LICENSE">MIT</a>
</p>

**ocboom** brings conversation autocomplete, a local prompt library, and four-style `boom` rewrites to the OpenCode TUI. Suggestions stay unselected until you choose one, and rewrites always open in a preview using your active model—`Enter` still sends.

```sh
opencode plugin add @ocboom/opencode
```

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/optimize-en-framed.png">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/demo-en.png" width="790" alt="ocboom in OpenCode: triggering the four-mode boom menu, comparing rewrites in the preview dialog, completing file:line paths from chat, and inserting a saved prompt.">
  </picture>
</p>

---

## Four styles from one word: `boom`

Finish a rough draft with a space and `boom` to rewrite it before sending. Inside the preview dialog, press <kbd>Tab</kbd> to compare all four styles on the same draft—completed modes stay cached for the dialog so switching back costs zero extra tokens.

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-clarify-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-clarify-light.png" width="346" alt="01 · Clarify &amp; structure (ocboom) — Strip noise into a clear prompt, keeping exact scope."></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-deeper-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-deeper-light.png" width="346" alt="02 · Deeper, not bigger (@felixrieseberg) — Demand primary code, local traces &amp; independent proof."></picture><br>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-delusional-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-delusional-light.png" width="346" alt="03 · A little delusional (@poteto) — Skip timid patches for 100x leaps &amp; uncheatable checks."></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-swarm-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-swarm-light.png" width="346" alt="04 · Swarm it! Zerg it! (@xQc) — Skip questions, unleash agent swarms &amp; test live."></picture>
</p>

<p align="center">
  <sub>Inspired by public prompting frameworks and community memes from <a href="https://x.com/felixrieseberg"><code>@felixrieseberg</code></a>, <a href="https://x.com/poteto"><code>@poteto</code></a>, and <a href="https://x.com/xQc"><code>@xQc</code></a> · Original hand-drawn illustrations, unaffiliated with the credited creators.</sub>
</p>

On terminals supporting Kitty or Sixel pixel graphics (Kitty, Ghostty, WezTerm, Foot), each style renders its hand-drawn portrait directly inside the picker and preview dialog. Native `@file` and image attachments stay intact when you replace your draft.

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/optimize-preview-en-framed.png" width="790" alt="ocboom rewrite preview dialog showing the top mode tab bar, cached mode dot, inline portrait, and rewritten prompt.">
</p>

<details>
<summary><b>Compare all four rewrites from one rough draft</b></summary>

<br>

**Input draft**

```text
my browser flight sim drops to 12 fps with 30 planes and missiles
desync, fix rendering and netcode without breaking hitreg boom
```

#### 01 · Clarify & structure (`ocboom`)

Fix two issues in the browser flight simulator without regressing missile hit detection:

- **Rendering performance:** Frame rate drops to ~12 fps when ~30 planes are dogfighting. Identify and resolve the render-loop bottleneck.
- **Multiplayer netcode:** Missiles desync between clients during dogfights. Fix state synchronization so missile trajectories stay consistent.
- **Constraint:** Existing missile hit detection accuracy and semantics must remain intact.

#### 02 · Deeper, not bigger (`@felixrieseberg`)

Diagnose and fix the 12 fps 30-plane lag and missile desync without breaking hit detection—grounded in primary sources:

1. **Read the real code first.** Inspect the render loop, mesh lifecycle, WebSocket tick sync, hit-detection code, and `package.json`. If a local match cannot run, state what is missing instead of guessing.
2. **Profile before editing.** Capture a 30-bot dogfight DevTools Performance + Memory trace (p95 frame time, draw calls, GC pauses, tick jitter) with exact `file:line` citations.
3. **Ship minimal, evidence-backed fixes** (e.g., instanced meshes, pooled vectors, authoritative tick reconciliation); benchmark competing designs locally with no unrelated refactors.
4. **Verify externally.** Compare before/after 30-bot traces and pass deterministic hit-detection tests under moving targets and high latency.

#### 03 · A little delusional (`@poteto`)

Push this browser flight sim from 12 fps at 30 planes to 500 planes dogfighting in one tab at a locked 60 fps, with deterministic, zero-desync missile hitreg.

Delete every per-plane draw call and every per-frame heap allocation in the hot loop; move rendering to GPU instancing and reconcile missile paths against authoritative ticks so lag never invents phantom hits or misses.

Prove it: run a 500-bot dogfight stress benchmark showing frame times under 16 ms with zero GC stalls, plus property tests verifying identical missile hit detection across jittered client latencies.

#### 04 · Swarm it! Zerg it! (`@xQc`)

30 planes dogfighting and it's 12 fps? Missiles aren't even syncing? That's literally unplayable. Stop thinking and start doing, man—my job is to write a slop prompt, your job is to execute. Don't worry about the tokens—don't just swarm it, ZERG it. Open up a bunch of subagents and start macrotasking this hard: zerg the rendering lag, zerg the netcode desync, and do NOT break missile hit detection.

If whatever's in there right now is janky trash, rip it out and rebuild it clean. Actually boot it up with 30 planes and test it live before you say a word—no “theoretically fixed” slop. Everybody mega cook, make no mistakes, and get back to work before I get really mad.

</details>

---

## Complete paths, symbols, and snippets from chat

Stop scrolling back through long threads to copy `src/images/streamDish.ts:42`. Inline code spans, code-block lines, table cells, and prose from the current session are indexed separately, so typing a few characters inserts the exact path or call without dragging the rest of the sentence along—and you can chain consecutive completions right away.

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/conversation-en-framed.png" width="790" alt="ocboom completing file:line locations directly from an assistant table in the conversation.">
</p>

---

## Save recurring prompts, reuse them by typing

Store the instructions you reuse across projects in a local library—no titles, tags, or folders to maintain. Press <kbd>Ctrl</kbd>+<kbd>S</kbd> on any selected suggestion to save it, then type a few matching characters later to insert the full prompt.

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/library-en-framed.png" width="790" alt="ocboom suggesting saved multi-line prompts with folded previews.">
</p>

---

## Shortcuts

| Task | Gesture |
| --- | --- |
| Show suggestions | Type **3 letters**, **2 Chinese chars**, a **path/symbol prefix**, or press <kbd>F12</kbd> |
| Insert or save a suggestion | <kbd>↑</kbd>/<kbd>↓</kbd> to select · <kbd>Enter</kbd> to insert · <kbd>Ctrl</kbd>+<kbd>S</kbd> to save |
| Rewrite rough draft | Append `boom` after whitespace (or Command palette → **ocboom**) |
| Compare & apply rewrite | <kbd>Tab</kbd> to switch styles · <kbd>R</kbd> to regenerate · <kbd>Enter</kbd> to replace |
| Manage saved prompts | Command palette → **ocboom** → **Open prompt library** / **Save current prompt** |

See [Usage details](https://github.com/lyl-build/ocboom/blob/v0.5.0/docs/usage.md) for inline preview editing, dismissal rules, attachment handling, and local storage boundaries.

## Compatibility & install options

Requires **OpenCode 2.3.0+** (TUI only) and **OpenTUI 0.8.4+**, using your active model with zero extra API keys. Validated on Windows x64 (Windows Terminal) and Ubuntu 24.04 x64 (X11); macOS is expected to work—see [VALIDATION.md](https://github.com/lyl-build/ocboom/blob/v0.5.0/VALIDATION.md).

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

Run `npm pack @ocboom/opencode` instead to get `ocboom-opencode-0.5.0.tgz` with the same plugin—extract it and skip the build.

From the plugin directory (`packages/ocboom`, `node_modules/@ocboom/opencode`, or the extracted `package`), generate its configuration:

```sh
bun -e "console.log(JSON.stringify({plugins:[require('node:url').pathToFileURL(process.cwd()).href]},null,2))"
```

Add the file URL to `plugins` in your OpenCode configuration environment's `cli.json`, keeping existing entries. Use the **package directory**, not `dist/tui.js`, then restart OpenCode. Remove the entry to disable ocboom.

</details>

---

<p align="center">
  <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/docs/usage.md">Usage details</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/CHANGELOG.md">Changelog</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/CONTRIBUTING.md">Contributing</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/VALIDATION.md">Validation</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/docs/brand/README.md">Brand assets</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/LICENSE">MIT License</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/THIRD_PARTY_NOTICES.md">Third-party notices</a>
</p>

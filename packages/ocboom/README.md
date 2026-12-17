<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-dark.svg">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-light.svg" width="700" alt="ocboom — Lazy typing. Lethal prompts. Chat autocomplete, prompt library &amp; boom rewrites for OpenCode.">
  </picture>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/v/@ocboom/opencode?color=B83B0A&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/dm/@ocboom/opencode?color=0E1116&label=downloads" alt="npm downloads"></a>
  <a href="https://github.com/lyl-build/ocboom/actions/workflows/check.yml"><img src="https://github.com/lyl-build/ocboom/actions/workflows/check.yml/badge.svg" alt="Check"></a>
  <img src="https://img.shields.io/badge/OpenCode-%E2%89%A5%202.3-0E1116" alt="OpenCode 2.3 or later">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-525866" alt="MIT license"></a>
</p>

<p align="center"><b>English</b> · <a href="README.zh-CN.md">简体中文</a></p>

<p align="center">
  <a href="#quick-start">Quick start</a> · <a href="#features">Features</a> · <a href="#boom-in-action"><code>boom</code> in action</a> · <a href="#why-ocboom">Why ocboom</a> · <a href="#keys">Keys</a> · <a href="docs/usage.md">Usage details</a> · <a href="CHANGELOG.md">Changelog</a>
</p>

**ocboom** is an OpenCode TUI plugin for the parts of prompting you'd rather not type twice. Type a few characters to pull paths, tables, code, or saved prompts into your input, or end a rough draft with `boom` to have your active model rewrite it across four modes. Nothing is auto-selected or auto-sent; `Enter` still sends.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/conversation-en-framed.png">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/demo-en.png" alt="ocboom demo in a debugging session: completing file:line locations from the agent's review table, inserting a saved code-review prompt, the boom rewrite menu, and the rewrite preview dialog.">
  </picture>
</p>

## Quick start

```sh
opencode plugin add @ocboom/opencode
```

Restart OpenCode and try either flow:

1. **Autocomplete:** type 3 English letters (or 2 Chinese characters) from the conversation or a saved prompt, press <kbd>↓</kbd>, then <kbd>Enter</kbd> to insert.
2. **Rewrite with `boom`:** finish a rough draft with a space and `boom`, pick a mode with <kbd>↓</kbd> and <kbd>Enter</kbd>, then review the rewrite in the preview dialog before replacing your draft.

Requires **OpenCode 2.3.0 or later**. No extra API keys or configuration: rewrites use whichever model OpenCode already has selected.

## Features

### 💬 Complete from the conversation

No scrolling back to highlight `src/payments/charge.ts:88` with a trackpad, and no mistyping symbol names. Type a few characters from any earlier reply (a file path, Markdown table cell, sentence, or code block) to complete from the match to the end of that fragment. Works across every page of the current session as history loads. [Screenshot](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/conversation-en-framed.png)

### ⭐ Save prompts without organizing them

Keep the prompts you end up rewriting every week (review checklists, release steps, repo house rules) without maintaining titles, tags, or folders. Save a prompt once, then type its first few characters to insert the full text. Press <kbd>Ctrl</kbd>+<kbd>S</kbd> on any selected suggestion to save it straight into the library. [Screenshot](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/library-en-framed.png)

### ✨ Rewrite rough drafts with `boom`

Type the messy version first, append `boom` after a space or newline—or run it from Command palette → **ocboom**—then pick a mode with <kbd>↓</kbd> and <kbd>Enter</kbd>:

| Mode | Inspired by | What it does |
| --- | --- | --- |
| **✨ Clarify & structure** | — | Cleans up a rough draft into a clear prompt without changing your scope. |
| **🔥 Deeper, not bigger** | `@felixrieseberg`<br>Felix Rieseberg (Claude at Anthropic, Electron co-maintainer); wrote the *"deeper, not bigger"* prompt framework. | Pushes for primary sources, real local tools, and independent verification without expanding scope. |
| **🚀 Unreal, yet provable** | `@poteto`<br>Lauren Tan (former React Compiler core team); popularized *"a little delusional"* agent prompting. | Turns cautious incremental asks into 10x–100x leaps, radical cuts, property tests, and formal invariants. |
| **🤬 Get back to work** *(for fun)* | `@xQc`<br>Twitch/Kick streamer whose chaotic AI coding-swarm streams spawned the *"get back to work"* meme. | Angry-boss tone, agent swarms, and zero excuses—while keeping your actual requirements intact. |

#### `boom` in action

Starting from the same one-line draft (actual unedited `GLM-5.4` outputs):

```text
the log viewer freezes past a few thousand lines, fix rendering and scrolling without breaking search highlight boom
```

<table width="100%">
  <thead>
    <tr>
      <th align="left" width="420">🔥 Deeper, not bigger<br><em>(from <code>@felixrieseberg</code>)</em></th>
      <th align="left" width="200">🚀 Unreal, yet provable<br><em>(from <code>@poteto</code>)</em></th>
      <th align="left" width="280">🤬 Get back to work<br><em>(for fun, from <code>@xQc</code>)</em></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top" width="420">
        <p>Our log viewer freezes once the log grows past a few thousand lines. Diagnose and fix the rendering and scrolling performance without regressing search highlighting. Work from evidence, not assumptions:</p>
        <ol>
          <li><strong>Locate the real code first.</strong> Find the log viewer implementation in this repo: the component(s) that render log lines, how lines are appended and stored, the scroll handlers, and the code path that applies search highlights. Read the dependency manifest and lockfile so anything you reach for is actually available at its installed version. If you cannot run or inspect the app locally, say so explicitly instead of guessing.</li>
          <li><strong>Reproduce and measure before changing anything.</strong> Load or generate a synthetic log large enough to trigger the freeze (e.g., 50k–100k lines; keep any temporary fixture out of the committed tree). Capture a performance profile with the tooling appropriate to this stack — for a web UI, a DevTools Performance recording. Record concrete numbers: initial render time, long tasks during wheel and programmatic scrolling, frame times, and DOM node count. Cite the exact functions and locations (file:line) where the time goes.</li>
          <li><strong>Name the root cause from that evidence.</strong> Typical suspects to confirm or rule out: unbounded DOM growth from rendering every line, synchronous layout reads/writes in the scroll path, or re-highlighting/re-rendering the whole buffer on each update. State which one it actually is here.</li>
          <li><strong>Implement the minimal fix for that cause</strong> — normally windowing/virtualization or incremental rendering. If multiple viable approaches exist (a virtualization library already in the dependency tree vs. manual windowing vs. CSS <code>content-visibility</code> where browser support allows), prototype the candidates quickly and decide by measurement; only bring a choice back to me if it's a genuine product trade-off. No unrelated refactors.</li>
          <li><strong>Preserve search highlighting.</strong> Highlights must still render on visible lines and matches must stay highlighted as they scroll into view. Don't change search semantics, match navigation, or styling beyond what the rendering change strictly requires.</li>
          <li><strong>Verify with measurements and tests, not eyeballing.</strong> Re-run the same profile scenario after the fix and report before/after numbers side by side; the bar is no long task over ~50 ms during steady scrolling and a DOM node count that stays bounded as the line count grows. Run the existing test suite, typecheck, and build — pre-existing search-highlight tests must pass unmodified. If a component/integration harness exists, add a regression test that mounts a large log, scrolls, and asserts highlighting in the visible window. Remove temporary fixtures and profiling scaffolding afterward.</li>
        </ol>
        <p>Deliver: the root cause with evidence (profile excerpts plus code citations), the files changed, the before/after measurements, how highlighting was verified, and any residual risks.</p>
      </td>
      <td valign="top" width="200">
        <p>Make the log viewer scroll 100 million lines at a locked 60fps — constant memory, zero jank, and search highlight still snapping onto every match instantly. Delete every rendering/scrolling code path whose cost scales with total line count instead of visible lines; if a frame touches anything off-screen, it's a bug. Prove it: load 10M lines, fling-scroll top to bottom, then jump straight to the last search hit, and show frame timings that never cross 16ms — with search highlight working exactly as it does today, not a single regression.</p>
      </td>
      <td valign="top" width="280">
        <p>🚨 ALL HANDS, THIS IS NOT A DRILL: the log viewer turns into an ice sculpture the second we cross a few thousand lines. A viewer that can't view is a paperweight. Un-freeze it. Clock's running.</p>
        <p><strong>The job — one shot, zero drama:</strong></p>
        <ul>
          <li>Fix the rendering so the log viewer stops freezing past a few thousand lines. Profile it, find the bottleneck, eliminate it.</li>
          <li>Fix scrolling: scrollbar drag, wheel, and jumping around a big log must all feel instant — no frozen frames, no jank, no "give it a second."</li>
          <li>Search highlight is LOAD-BEARING. It works today; it keeps working after your changes. Matched lines still highlight, highlights still line up with the correct rows, and they survive scrolling. If you trade highlight for speed, that's not a fix, that's a downgrade — do not bring me a downgrade.</li>
          <li>This is one tight, focused job: lock in and blast straight through. Only if you spot genuinely independent fronts, spin up parallel subagents, swarm it, and merge into ONE clean coherent change — never a pile of patches arguing with each other.</li>
        </ul>
        <p><strong>Before you dare call it done — PROVE it:</strong></p>
        <ul>
          <li>Load the viewer well past the break point — tens of thousands of lines, not a cozy little sample.</li>
          <li>Scroll top to bottom, bottom to top, fast and repeatedly. Zero freezes, zero stutter.</li>
          <li>Run a search: highlights render, stay pinned to the right lines, and keep working while scrolling.</li>
          <li>Confirm nothing else in the viewer regressed in the process.</li>
        </ul>
        <p>No excuses, no endless clarifying questions about my childhood feelings toward rendering — you're the engineer, engineer. Ship the fix AND the proof. Now move, people — that viewer thaws TODAY, and everybody back to work before I start personally scrolling that log line by line to check. GO. 🚨</p>
      </td>
    </tr>
  </tbody>
</table>

Every rewrite opens in a preview dialog—never auto-sent—where you can replace your draft (<kbd>Enter</kbd>), edit inline (<kbd>Ctrl</kbd>+<kbd>E</kbd>, then <kbd>Ctrl</kbd>+<kbd>R</kbd>), save to your library without closing (<kbd>Ctrl</kbd>+<kbd>S</kbd>), retry on error (<kbd>Enter</kbd>), or discard (<kbd>Esc</kbd>). [Menu](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-en-framed.png) · [Preview](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-preview-en-framed.png)

## Why ocboom

- **`Enter` still sends.** Suggestions stay unselected until you press <kbd>↑</kbd>/<kbd>↓</kbd>, and `boom` rewrites always open in a preview dialog—never auto-sent.
- **Works where you read.** Matches prose, table cells, and code blocks across every page of the current session.
- **Uses your active OpenCode model.** Rewrites call OpenCode's native `session.generate`—or, on the Home screen before a session exists, its text generation with the selected model—with no extra API keys and nothing added to chat history.
- **Preserves native attachments.** Replacing a draft keeps `@file` and image attachment marks intact, and expands collapsed pasted blocks cleanly.
- **Easy to undo.** An insertion is one native undo step; a replacement is two.
- **Clear about your data.** Saved prompts stay in your local OpenCode configuration, with no titles or folders to manage. `boom` sends your draft and session context to your active model, just like a regular message.

## Keys

Type **three English letters** or **two Chinese characters** to get suggestions, or append `boom` after whitespace to rewrite a draft.
💬 completes conversation text from the match · ⭐ inserts a saved prompt in full · ✨ / 🔥 / 🚀 / 🤬 open the rewrite preview.

| Action | How |
| --- | --- |
| Choose and insert / run | <kbd>↑</kbd>/<kbd>↓</kbd>, then <kbd>Enter</kbd> |
| Save the selected suggestion | <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| Close suggestions | <kbd>Esc</kbd> |
| Open or close the menu manually | <kbd>F12</kbd> |
| Rewrite rough draft | Append `boom` (or Command palette → **ocboom**), then <kbd>↑</kbd>/<kbd>↓</kbd> and <kbd>Enter</kbd> |
| Apply / retry / discard rewrite | <kbd>Enter</kbd> to replace (or retry on error); <kbd>Esc</kbd> to cancel or discard |
| Edit or save rewrite in preview | <kbd>Ctrl</kbd>+<kbd>E</kbd> to edit (<kbd>Ctrl</kbd>+<kbd>R</kbd> to replace); <kbd>Ctrl</kbd>+<kbd>S</kbd> to save without closing |
| Save your draft | Command palette → **ocboom** → **Save current prompt**, then <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| Reuse a saved prompt | Command palette → **ocboom** → **Open prompt library**, then <kbd>Ctrl</kbd>+<kbd>R</kbd> |

The menu shows up to eight rows, with up to three preview rows per match. Conversation suggestions use all completed user and assistant messages in the current session, appearing as history pages load.

## Compatibility

| | Supported |
| --- | --- |
| OpenCode | 2.3.0 or later, below 3 (TUI only) |
| OpenTUI | 0.8.4 or later, below 1 |
| Tested on | Windows x64 (Windows Terminal) and Ubuntu 24.04 x64 (X11) |

macOS is expected to work but has not been validated. See [VALIDATION.md](VALIDATION.md) for test coverage and known limitations.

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
  <a href="docs/usage.md">Usage details</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="CONTRIBUTING.md">Contributing</a> · <a href="VALIDATION.md">Tests and limitations</a><br>
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/brand/README.md">Brand assets</a> · <a href="LICENSE">MIT License</a> · <a href="THIRD_PARTY_NOTICES.md">Third-party notices</a>
</p>

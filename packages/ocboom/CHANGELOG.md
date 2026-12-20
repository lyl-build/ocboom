# Changelog

All notable changes to ocboom are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [0.5.0] - 2026-12-20

### Added

- **Inline TUI persona portraits**: progressive Kitty/Sixel pixel avatars (`88×88` RGBA pre-composited onto the active dialog surface) in both the `boom` picker and rewrite preview dialog, with automatic text-only fallback on non-graphics terminals and clean light/dark theme blending.
- **Brand kit & bilingual lockups**: four hand-drawn persona portraits (`docs/brand/personas/*`), mode badges, English and Simplified Chinese dark/light hero lockups, and a redesigned social preview card.

### Changed

- **Redesigned `boom` modes & preview dialog**: upgraded mode names and prompt kernels—**Clarify & structure**, **Deeper, not bigger** (`@felixrieseberg`), **A little delusional** (`@poteto`), and **Swarm it! Zerg it!** (`@xQc`)—with a top-tabbed preview dialog, per-dialog mode cache, `r` regenerate, live `lines · chars` inline editing (`Ctrl+E`), and tool-free fallback when a session generation returns empty text.
- **Improved conversation autocomplete**: tiered extraction surfacing atomic inline code spans, Markdown table cells, and meaningful code lines; compound path/member token preservation; mid-sentence Chinese and multi-word suffix queries; boundary-aware ranking; and no-op completion filtering.
- **Overhauled documentation & demos**: streamlined EN/ZH READMEs and usage guides with four-mode persona cards, 2×2 prompt comparisons, refreshed screenshots, and updated looping demo APNGs.

### Fixed

- **Live session, Unicode & composer edge cases**: track live SolidJS session store updates for autocomplete, allow `boom` above bottom-tray attachments, keep UTF-16 offset maps aligned for astral characters (surrogate pairs and emoji), fall back to raw text for Markdown-only saved prompts, prevent avatar ghosting on non-optimize rows, arm the dismiss cooldown only when the popup was open, and fix wrapped scrollbox height updates on resize.

## [0.4.1] - 2026-12-17

### Added

- **Conversation autocomplete**: fuzzy and contiguous full-session search across completed user and assistant turns (file paths, Markdown table cells, sentences, and code blocks) with inline completion from the match to the end of the fragment.
- **Local prompt library**: save and reuse recurring prompts without titles, tags, or folders (`Ctrl+S` from the suggestion menu or composer); stored locally via OpenCode plugin state.
- **`boom` prompt rewriting**: append `boom` to any rough draft (or trigger from the command palette) to pick across four modes—**Clarify & structure**, **Deeper, not bigger** (`@felixrieseberg`), **Unreal, yet provable** (`@poteto`), and **Get back to work** (`@xQc`)—running through `session.generate` with a Home-screen fallback, preserving native `@file` and image attachments, and opening a preview dialog before anything is replaced or sent.
- **OpenCode 2.3.0 / OpenTUI 0.8.4 compatibility**: peer dependency ranges (`@opencode/plugin >=2.3.0 <3`, OpenTUI `>=0.8.4 <1`) and native undo-safe composer edits.
- **Brand, docs & release pipeline**: deterministic vector brand assets (`docs/brand/*`), framed screenshots and looping EN/ZH demo APNGs, English and Simplified Chinese documentation, and automated npm publication as `@ocboom/opencode` with Sigstore provenance.

[0.5.0]: https://github.com/lyl-build/ocboom/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/lyl-build/ocboom/tree/v0.4.1

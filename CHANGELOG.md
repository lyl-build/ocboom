# Changelog

All notable changes to ocboom are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [0.4.1] - 2026-12-17

### Added

- **Conversation autocomplete**: fuzzy and contiguous full-session search across completed user and assistant turns (file paths, Markdown table cells, sentences, and code blocks) with inline completion from the match to the end of the fragment.
- **Local prompt library**: save and reuse recurring prompts without titles, tags, or folders (`Ctrl+S` from the suggestion menu or composer); stored locally via OpenCode plugin state.
- **`boom` prompt rewriting**: append `boom` to any rough draft (or trigger from the command palette) to pick across four modes—**Clarify & structure**, **Deeper, not bigger** (`@felixrieseberg`), **Unreal, yet provable** (`@poteto`), and **Get back to work** (`@xQc`)—running through `session.generate` with a Home-screen fallback, preserving native `@file` and image attachments, and opening a preview dialog before anything is replaced or sent.
- **OpenCode 2.3.0 / OpenTUI 0.8.4 compatibility**: peer dependency ranges (`@opencode/plugin >=2.3.0 <3`, OpenTUI `>=0.8.4 <1`) and native undo-safe composer edits.
- **Brand, docs & release pipeline**: deterministic vector brand assets (`docs/brand/*`), framed screenshots and looping EN/ZH demo APNGs, English and Simplified Chinese documentation, and automated npm publication as `@ocboom/opencode` with Sigstore provenance.

[0.4.1]: https://github.com/lyl-build/ocboom/tree/v0.4.1

import { Plugin } from "@opencode/plugin/tui"
import type { JSX } from "@opentui/solid"
import { createEffect, createMemo, onCleanup, onMount, untrack } from "solid-js"
import { bindComposer, savedText, type Snapshot } from "./composer"
import { copy } from "./copy"
import { showToast } from "./dialog"
import { conversationHistory } from "./history"
import { createLibrary } from "./library"
import { libraryDialog } from "./library-dialog"
import { OPTIMIZE_MODES, prepareOptimizeInput, type OptimizeMode } from "./optimize"
import { optimizeDialog } from "./optimize-dialog"
import { prepare } from "./search"
import { suggestions } from "./suggestions"

export default Plugin.define({
  id: "ocboom",
  setup(context) {
    const library = createLibrary(context.storage)
    const lifetime = new AbortController()
    let active: { composer: ReturnType<typeof bindComposer>; menu: ReturnType<typeof suggestions> } | undefined

    const reportApplyFailure = (result: string, staleMessage: string) => {
      if (result !== "applied") showToast(context, result === "protected" ? copy.protected : staleMessage, "warning")
    }

    const insert = (target: Snapshot, text: string) => {
      if (!active) return reportApplyFailure("stale", copy.stale)
      reportApplyFailure(
        active.composer.apply(target, {
          start: target.selection?.start ?? target.cursor,
          end: target.selection?.end ?? target.cursor,
          text,
        }),
        copy.stale,
      )
    }

    const replace = (target: Snapshot, text: string) => {
      if (!active) return
      reportApplyFailure(active.composer.applyOptimized(target, text), copy.optimizeStale)
    }

    const runOptimize = (mode: OptimizeMode, provided?: Snapshot, stripBoom = false) => {
      const target = provided ?? active?.composer.current(true, true)
      if (!target) return showToast(context, copy.unavailable, "warning")
      if (!prepareOptimizeInput(target, stripBoom).draft) return showToast(context, copy.noTextToOptimize, "warning")
      active?.menu.close(true)
      optimizeDialog(context, library, target, mode, stripBoom, replace, lifetime.signal)
    }

    const save = (selection = false) => {
      const target = active?.composer.current(true, true)
      if (!target) return showToast(context, copy.unavailable, "warning")
      const text = savedText(target, selection)
      if (!text.trim()) return showToast(context, copy.noText, "warning")
      active?.menu.close(true)
      libraryDialog(context, library, target, insert, lifetime.signal).save(text)
    }

    context.keymap.layer(() => ({
      mode: "global",
      commands: [
        {
          id: "ocboom.suggestions",
          title: copy.show,
          group: copy.brand,
          palette: true,
          bind: false,
          run: () => active?.menu.toggle(),
        },
        { id: "ocboom.save", title: copy.saveCurrent, group: copy.brand, palette: true, run: () => save() },
        {
          id: "ocboom.save-selection",
          title: copy.saveSelection,
          group: copy.brand,
          palette: true,
          run: () => save(true),
        },
        {
          id: "ocboom.library",
          title: copy.openLibrary,
          group: copy.brand,
          palette: true,
          run() {
            const target = active?.composer.current(true, true)
            active?.menu.close(true)
            void libraryDialog(context, library, target, insert, lifetime.signal).open()
          },
        },
        ...OPTIMIZE_MODES.map((spec) => ({
          id: spec.commandId,
          title: spec.commandTitle,
          group: copy.brand,
          palette: true as const,
          run: () => runOptimize(spec.mode, undefined, true),
        })),
        {
          id: "ocboom.automatic",
          title: library.state.automaticSuggestions ? copy.disable : copy.enable,
          group: copy.brand,
          palette: true,
          run: () => library.toggle().catch(() => showToast(context, copy.settingFailed, "error")),
        },
      ],
    }))
    context.keymap.layer(() => ({ commands: [{ bind: "f12", run: () => active?.menu.toggle() }] }))

    const unmount = context.ui.slot({
      append: "prompt.footer",
      render(input) {
        let refresh = () => {}
        const composer = bindComposer(context, input, () => refresh())
        const history = conversationHistory(context, () => input.sessionID)
        const items = createMemo(() => prepare(history.entries(), library.state.prompts))
        const menu = suggestions(
          context,
          composer,
          items,
          () => library.state.automaticSuggestions,
          (text) => libraryDialog(context, library, composer.current(true, true), insert, lifetime.signal).save(text),
          history,
          (mode, target) => runOptimize(mode, target, true),
        )
        refresh = () => {
          if (composer.current(true)) active = { composer, menu }
          menu.refresh()
        }
        createEffect(() => {
          input.sessionID
          input.mode
          untrack(refresh)
        })
        onMount(() => composer.mount())
        onCleanup(() => {
          if (active?.composer === composer) active = undefined
          composer.dispose()
        })
        return composer.marker as unknown as JSX.Element
      },
    })

    return () => {
      lifetime.abort()
      unmount()
    }
  },
})

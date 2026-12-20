import type { Context } from "@opencode/plugin/tui/context"
import type { TextareaRenderable, ScrollBoxRenderable } from "@opentui/core"
import { createSignal, onCleanup, Show } from "solid-js"
import { useTerminalDimensions } from "@opentui/solid"
import type { Snapshot } from "./composer"
import { copy, formatTime } from "./copy"
import {
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogScrollText,
  DialogTextarea,
  MODAL_PRIORITY,
  NARROW_DIALOG_WIDTH,
  closeOnAbort,
  showToast,
  textStats,
  withAbortClose,
} from "./dialog"
import type { Library, SavedPrompt } from "./library"
import { prepare, rank } from "./search"

const MAX_PREVIEW_LINES = 20
const MAX_EDITOR_ROWS = 14
const MIN_EDITOR_ROWS = 3
const LARGE_DIALOG_MAX_WIDTH = 88
const DELETE_PREVIEW_MAX_CHARS = 120

export function libraryDialog(
  context: Context,
  library: Library,
  target: Snapshot | undefined,
  insert: (target: Snapshot, text: string) => void,
  signal: AbortSignal,
) {
  let current: string | undefined

  const preview = (prompt: SavedPrompt) => {
    if (signal.aborted) return
    current = prompt.id
    context.ui.dialog.show(() => {
      context.ui.dialog.set({ size: "large", centered: true })
      onCleanup(closeOnAbort(context, signal))
      const dimensions = useTerminalDimensions()
      const dialog = context.theme.surface("dialog")
      const narrow = () => dimensions().width < NARROW_DIALOG_WIDTH
      const [lines, setLines] = createSignal(prompt.text.split("\n").length)
      let scroll: ScrollBoxRenderable
      context.keymap.layer(() => ({
        mode: "modal",
        priority: MODAL_PRIORITY,
        commands: [
          { bind: "up", run: () => scroll.scrollBy(-1) },
          { bind: "down", run: () => scroll.scrollBy(1) },
          { bind: "pageup", run: () => scroll.scrollBy(-scroll.height) },
          { bind: "pagedown", run: () => scroll.scrollBy(scroll.height) },
          { bind: "ctrl+r", enabled: Boolean(target), run: () => apply(prompt) },
          { bind: "ctrl+e", run: () => edit(prompt.text, prompt, true) },
          { bind: "escape", run: () => void browse() },
        ],
      }))
      return (
        <DialogBody context={context} narrow={narrow()}>
          <DialogHeader context={context} title={copy.preview} close={() => void browse()} />
          <DialogScrollText
            context={context}
            text={prompt.text}
            height={Math.max(1, Math.min(MAX_PREVIEW_LINES, dimensions().height - (narrow() ? 18 : 13), lines()))}
            onRef={(node) => (scroll = node)}
            onLines={setLines}
          />
          <text fg={dialog.text.muted} wrapMode="none" truncate>
            {[...textStats(prompt.text), copy.savedAt(formatTime(prompt.updatedAt, new Date()))].join(" · ")}
          </text>
          <DialogFooter
            context={context}
            narrow={narrow()}
            left={[
              { title: copy.back, key: "esc", run: () => void browse() },
              { title: copy.edit, key: "ctrl+e", run: () => edit(prompt.text, prompt, true) },
            ]}
            right={
              target
                ? [
                    {
                      title: target.selection ? copy.replaceSelection : copy.insert,
                      key: "ctrl+r",
                      run: () => apply(prompt),
                    },
                  ]
                : []
            }
          />
        </DialogBody>
      )
    })
  }

  const apply = (prompt: SavedPrompt) => {
    if (!target) return showToast(context, copy.unavailable, "warning")
    context.ui.dialog.clear()
    queueMicrotask(() => insert(target, prompt.text))
  }

  const edit = (text = "", expected?: SavedPrompt, fromPreview = false) => {
    if (expected) current = expected.id
    return promptForm(
      context,
      library,
      text,
      expected,
      (saved) => {
        if (saved) return preview(saved)
        if (fromPreview && expected) return preview(expected)
        void browse()
      },
      signal,
      !expected ? copy.newPrompt : undefined,
    )
  }

  const confirmDelete = (prompt: SavedPrompt, prompts: readonly SavedPrompt[]) => {
    current = prompt.id
    const pending = context.ui.dialog.confirm({
      title: copy.deletePrompt,
      message: Array.from(prompt.text.replace(/\s+/g, " ").trim()).slice(0, DELETE_PREVIEW_MAX_CHARS).join(""),
      label: { confirm: copy.delete, cancel: copy.cancel },
    })
    void withAbortClose(context, signal, pending).then(async (confirmed) => {
      if (signal.aborted) return
      if (confirmed)
        await library.remove(prompt).then(
          (removed) => {
            if (!removed) return showToast(context, copy.conflict, "warning")
            const index = prompts.indexOf(prompt)
            current = prompts[index + 1]?.id ?? prompts[index - 1]?.id
          },
          () => showToast(context, copy.deleteFailed, "error"),
        )
      void browse()
    })
  }

  const browse = async () => {
    if (signal.aborted) return
    const prompts = library.state.prompts.map((prompt) => ({ ...prompt })).toSorted((a, b) => b.updatedAt - a.updatedAt)
    const prepared = prepare([], prompts)
    const now = new Date()
    const options = prompts.map((prompt, index) => {
      const lineCount = prompt.text.split("\n").length
      return {
        title: (prepared[index].readable || prompt.text).replace(/\s+/g, " ").trim(),
        // The host right-aligns the footer and drops it when the row is too narrow.
        footer: [...(lineCount > 1 ? [copy.lines(lineCount)] : []), formatTime(prompt.updatedAt, now)].join(" · "),
        value: prompt,
      }
    })
    const byID = new Map(options.map((option) => [`saved:${option.value.id}`, option]))
    const pending = context.ui.dialog.select({
      title: copy.library,
      placeholder: prompts.length ? copy.search : copy.emptyLibrary,
      options,
      current: prompts.find((prompt) => prompt.id === current),
      search: (query) => rank(prepared, query).map((item) => byID.get(item.entry.id)!),
      actions: [
        { bind: "ctrl+a", title: copy.newAction, selection: "none", onTrigger: () => edit() },
        { bind: "ctrl+e", title: copy.edit, onTrigger: (prompt) => edit(prompt.text, prompt) },
        { bind: "ctrl+d", title: copy.delete, onTrigger: (prompt) => confirmDelete(prompt, prompts) },
        ...(target
          ? [
              {
                bind: "ctrl+r",
                title: target.selection ? copy.replaceSelection : copy.insert,
                onTrigger: apply,
              },
            ]
          : []),
      ],
    })
    // The host groups selection actions on the right; a large dialog keeps the whole footer on one row.
    context.ui.dialog.set({ size: "large" })
    const selected = await withAbortClose(context, signal, pending)
    if (signal.aborted) return
    if (selected) preview(selected)
  }

  return {
    open: browse,
    save: (text: string) => promptForm(context, library, text, undefined, () => {}, signal, copy.saveToLibrary, true),
  }
}

export function promptForm(
  context: Context,
  library: Library,
  initial: string,
  expected: SavedPrompt | undefined,
  done: (prompt?: SavedPrompt) => void,
  signal: AbortSignal,
  title: string = expected ? copy.editPrompt : copy.saveToLibrary,
  notify = false,
) {
  // Retained across re-mounts when the user cancels the discard-changes confirmation.
  let text = initial
  let finishing = false
  let busy = false

  const confirmDiscard = () => {
    if (finishing || signal.aborted) return
    if (busy) return show()
    if (text === initial) return done()
    const pending = context.ui.dialog.confirm({
      title: copy.discard,
      message: copy.discardMessage,
      label: { confirm: copy.discardAction, cancel: copy.keepEditing },
    })
    void withAbortClose(context, signal, pending).then((discard) => {
      if (signal.aborted) return
      if (discard) return done()
      show()
    })
  }

  const show = () => {
    if (signal.aborted) return
    context.ui.dialog.show(
      () => {
        context.ui.dialog.set({ size: "large", centered: true })
        onCleanup(closeOnAbort(context, signal))
        const dimensions = useTerminalDimensions()
        const dialog = context.theme.surface("dialog")
        const narrow = () => dimensions().width < NARROW_DIALOG_WIDTH
        const [error, setError] = createSignal("")
        const [pending, setPending] = createSignal(false)
        const [draft, setDraft] = createSignal(text)
        const [rows, setRows] = createSignal(text.split("\n").length)
        let body: TextareaRenderable

        const save = (asNew = false) => {
          if (busy) return
          text = body.plainText
          busy = true
          setPending(true)
          void library
            .save({ text }, asNew ? undefined : expected)
            .then(
              (result) => {
                if (signal.aborted) return
                if (result.status === "empty") return setError(copy.emptyText)
                if (result.status === "conflict") return setError(copy.conflict)
                finishing = true
                context.ui.dialog.clear()
                if (result.status === "duplicate") showToast(context, copy.duplicate)
                if (notify && result.status !== "duplicate") showToast(context, copy.saved)
                done(result.prompt)
              },
              () => setError(copy.failed),
            )
            .finally(() => {
              busy = false
              setPending(false)
            })
        }

        const cancel = () => {
          text = body.plainText
          if (!busy) context.ui.dialog.clear()
        }

        const changed = (node: TextareaRenderable) => {
          text = node.plainText
          setDraft(text)
          setRows(node.virtualLineCount)
        }

        context.keymap.layer(() => ({
          mode: "modal",
          priority: MODAL_PRIORITY,
          commands: [
            { bind: "ctrl+s", run: () => save() },
            { bind: "ctrl+o", enabled: error() === copy.conflict, run: () => save(true) },
            { bind: "escape", run: cancel },
          ],
        }))

        return (
          <DialogBody context={context} narrow={narrow()}>
            <DialogHeader context={context} title={title} close={cancel} />
            <DialogTextarea
              context={context}
              initialValue={text}
              // Grow with the draft (plus a spare row for the cursor) instead of opening a mostly empty box.
              height={editorHeight(rows(), dimensions(), narrow(), error())}
              onRef={(node) => (body = node)}
              onReady={(node) => setRows(node.virtualLineCount)}
              onContentChange={changed}
              onSizeChange={(node) => setRows(node.virtualLineCount)}
            />
            <Show
              when={error()}
              fallback={
                <text fg={dialog.text.muted} wrapMode="none" truncate>
                  {draft().trim() ? textStats(draft()).join(" · ") : copy.local}
                </text>
              }
            >
              <text fg={dialog.text.feedback.error.base}>{error()}</text>
            </Show>
            <DialogFooter
              context={context}
              narrow={narrow()}
              left={[
                { title: copy.cancel, key: "esc", run: cancel },
                ...(error() === copy.conflict ? [{ title: copy.saveAsNew, key: "ctrl+o", run: () => save(true) }] : []),
              ]}
              right={[
                pending()
                  ? { title: copy.saving, run: () => {}, disabled: true }
                  : { title: copy.save, key: "ctrl+s", run: () => save() },
              ]}
            />
          </DialogBody>
        )
      },
      () => queueMicrotask(confirmDiscard),
    )
  }

  show()
}

function editorHeight(rows: number, dimensions: { width: number; height: number }, narrow: boolean, error: string) {
  const innerWidth = Math.max(1, Math.min(LARGE_DIALOG_MAX_WIDTH, dimensions.width - 4) - (narrow ? 4 : 8))
  const extraErrorLines = error ? Math.ceil(Bun.stringWidth(error) / innerWidth) - 1 : 0
  return Math.max(MIN_EDITOR_ROWS, Math.min(rows + 1, MAX_EDITOR_ROWS, dimensions.height - (narrow ? 18 : 13) - extraErrorLines))
}

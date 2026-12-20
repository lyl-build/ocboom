import type { Context } from "@opencode/plugin/tui/context"
import { TextAttributes, type ScrollBoxRenderable, type TextareaRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createSignal, For, Match, onCleanup, onMount, Show, Switch, untrack } from "solid-js"
import { avatarImage, supportsGraphics } from "./avatar"
import type { Snapshot } from "./composer"
import { copy } from "./copy"
import {
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogScrollText,
  DialogTextarea,
  MODAL_PRIORITY,
  NARROW_DIALOG_WIDTH,
  closeOnAbort,
  showToast,
  textStats,
  type DialogAction,
} from "./dialog"
import type { Library } from "./library"
import { OPTIMIZE_MODES, generateOptimizedPrompt, prepareOptimizeInput, type OptimizeMode } from "./optimize"

const AVATAR_MIN_WIDTH = 80
const AVATAR_MIN_HEIGHT = 24
const AVATAR_WIDTH = 10
const AVATAR_HEIGHT = 4
const MAX_PREVIEW_LINES = 18
const MAX_EDITOR_ROWS = 14
const MIN_EDITOR_ROWS = 3
const ERROR_SUMMARY_MAX_CHARS = 160

export function optimizeDialog(
  context: Context,
  library: Library,
  target: Snapshot,
  mode: OptimizeMode,
  stripBoom: boolean,
  apply: (target: Snapshot, text: string) => void,
  signal: AbortSignal,
) {
  if (signal.aborted) return
  const prepared = prepareOptimizeInput(target, stripBoom)
  let controller: AbortController | undefined
  let timer: ReturnType<typeof setInterval> | undefined

  const stopRequest = () => {
    clearInterval(timer)
    timer = undefined
    controller?.abort()
    controller = undefined
  }

  context.ui.dialog.show(() => {
    context.ui.dialog.set({ size: "large", centered: true })
    const closeAbort = closeOnAbort(context, signal)
    onCleanup(() => {
      stopRequest()
      closeAbort()
    })
    const dimensions = useTerminalDimensions()
    const dialog = context.theme.surface("dialog")
    const narrow = () => dimensions().width < NARROW_DIALOG_WIDTH
    const [graphics, setGraphics] = createSignal(supportsGraphics(context.renderer))
    const refreshGraphics = () => setGraphics(supportsGraphics(context.renderer))
    context.renderer.on("capabilities", refreshGraphics)
    onCleanup(() => context.renderer.off("capabilities", refreshGraphics))
    const [activeMode, setActiveMode] = createSignal<OptimizeMode>(mode)
    const [cachedModes, setCachedModes] = createSignal<readonly OptimizeMode[]>([])
    const [status, setStatus] = createSignal<"loading" | "ready" | "editing" | "error">("loading")
    const [elapsed, setElapsed] = createSignal(0)
    const [result, setResult] = createSignal("")
    const [error, setError] = createSignal("")
    const [saving, setSaving] = createSignal(false)
    const [lines, setLines] = createSignal(1)
    const [rows, setRows] = createSignal(MIN_EDITOR_ROWS)
    const cache = new Map<OptimizeMode, string>()
    let scroll: ScrollBoxRenderable
    let body: TextareaRenderable | undefined

    const active = () => OPTIMIZE_MODES.find((item) => item.mode === activeMode())!
    const modelName = () => context.ui.model.current()?.modelID
    const currentText = () => (status() === "editing" ? (body?.plainText ?? result()) : result())
    const showAvatar = () =>
      graphics() &&
      dimensions().width >= AVATAR_MIN_WIDTH &&
      dimensions().height >= AVATAR_MIN_HEIGHT &&
      status() !== "editing"

    const setCachedResult = (targetMode: OptimizeMode, text: string) => {
      cache.set(targetMode, text)
      setCachedModes([...cache.keys()])
    }

    const showReadyResult = (text: string) => {
      setError("")
      setResult(text)
      setLines(text.split("\n").length)
      setStatus("ready")
    }

    const start = (targetMode = activeMode(), force = false) => {
      stopRequest()
      if (signal.aborted) return
      if (!force) {
        const cached = cache.get(targetMode)
        if (cached !== undefined) {
          showReadyResult(cached)
          scroll?.scrollTo(0)
          return
        }
      }
      if (force) {
        cache.delete(targetMode)
        setCachedModes([...cache.keys()])
      }
      const current = new AbortController()
      controller = current
      setElapsed(0)
      setError("")
      setStatus("loading")
      timer = setInterval(() => setElapsed((value) => value + 1), 1000)
      void generateOptimizedPrompt(
        context,
        {
          sessionID: target.session,
          mode: targetMode,
          draft: prepared.draft,
          attachments: prepared.attachments,
        },
        AbortSignal.any([signal, current.signal]),
      ).then(
        (text) => {
          if (current.signal.aborted || signal.aborted) return
          stopRequest()
          setCachedResult(targetMode, text)
          showReadyResult(text)
        },
        (reason: unknown) => {
          if (current.signal.aborted || signal.aborted) return
          stopRequest()
          setError(formatError(reason))
          setStatus("error")
        },
      )
    }

    const switchMode = (next: OptimizeMode) => {
      if (status() === "editing" || next === activeMode()) return
      setActiveMode(next)
      start(next)
    }

    const stepMode = (delta: 1 | -1) => {
      const index = OPTIMIZE_MODES.findIndex((item) => item.mode === activeMode())
      switchMode(OPTIMIZE_MODES[(index + delta + OPTIMIZE_MODES.length) % OPTIMIZE_MODES.length].mode)
    }

    const close = () => {
      stopRequest()
      context.ui.dialog.clear()
    }

    const applyResult = (text: string) => {
      if (!text.trim()) return showToast(context, copy.optimizeEmpty, "warning")
      stopRequest()
      context.ui.dialog.clear()
      queueMicrotask(() => apply(target, text))
    }

    const save = () => {
      const state = status()
      if (saving() || (state !== "ready" && state !== "editing")) return
      const text = currentText()
      if (state === "editing") setResult(text)
      if (!text.trim()) return showToast(context, copy.emptyText, "warning")
      setSaving(true)
      void library
        .save({ text })
        .then(
          (outcome) => {
            if (signal.aborted) return
            if (outcome.status === "empty") return showToast(context, copy.emptyText, "warning")
            if (outcome.status === "duplicate") return showToast(context, copy.duplicate)
            if (outcome.status === "conflict") return showToast(context, copy.conflict, "warning")
            showToast(context, copy.saved)
          },
          () => {
            if (!signal.aborted) showToast(context, copy.failed, "error")
          },
        )
        .finally(() => setSaving(false))
    }

    const enterEdit = () => {
      if (status() !== "ready") return
      setRows(result().split("\n").length)
      setStatus("editing")
    }

    const leaveEdit = () => {
      if (status() !== "editing") return
      const edited = currentText()
      setCachedResult(activeMode(), edited)
      showReadyResult(edited)
    }

    context.keymap.layer(() => ({
      mode: "modal",
      priority: MODAL_PRIORITY,
      commands: [
        { bind: "up", enabled: status() === "ready", run: () => scroll.scrollBy(-1) },
        { bind: "down", enabled: status() === "ready", run: () => scroll.scrollBy(1) },
        { bind: "pageup", enabled: status() === "ready", run: () => scroll.scrollBy(-scroll.height) },
        { bind: "pagedown", enabled: status() === "ready", run: () => scroll.scrollBy(scroll.height) },
        { bind: "tab", enabled: status() !== "editing", run: () => stepMode(1) },
        { bind: "shift+tab", enabled: status() !== "editing", run: () => stepMode(-1) },
        { bind: "left", enabled: status() !== "editing", run: () => stepMode(-1) },
        { bind: "right", enabled: status() !== "editing", run: () => stepMode(1) },
        { bind: "r", enabled: status() === "ready", run: () => start(activeMode(), true) },
        {
          bind: "return",
          enabled: status() === "ready" || status() === "error",
          run: () => (status() === "error" ? start(activeMode(), true) : applyResult(result())),
        },
        { bind: "ctrl+r", enabled: status() === "editing", run: () => applyResult(currentText()) },
        { bind: "ctrl+e", enabled: status() === "ready", run: enterEdit },
        { bind: "ctrl+s", enabled: status() === "ready" || status() === "editing", run: save },
        { bind: "escape", run: () => (status() === "editing" ? leaveEdit() : close()) },
      ],
    }))

    onMount(() => start(mode))

    const title = () => {
      if (status() === "error") return copy.optimizeFailed
      if (status() === "editing") return copy.editPrompt
      return copy.optimizeDialogTitle
    }

    // Track the reactive `result()` signal directly so line/char counts update live while editing.
    const metadata = () => {
      const model = modelName()
      return [
        ...textStats(result()),
        ...(prepared.attachments.length ? [copy.attachmentsKept(prepared.attachments.length)] : []),
        ...(model ? [model] : []),
      ].join(" · ")
    }

    const saveAction = (): DialogAction => ({
      title: saving() ? copy.saving : copy.save,
      key: saving() ? undefined : "ctrl+s",
      run: save,
      disabled: saving(),
    })

    const leftActions = (): DialogAction[] => {
      if (status() === "loading") return [{ title: copy.cancel, key: "esc", run: close }]
      if (status() === "error") return [{ title: copy.close, key: "esc", run: close }]
      if (status() === "editing") return [{ title: copy.back, key: "esc", run: leaveEdit }, saveAction()]
      return [
        { title: copy.discardResult, key: "esc", run: close },
        { title: copy.edit, key: "ctrl+e", run: enterEdit },
        saveAction(),
        { title: copy.regenerate, key: "r", run: () => start(activeMode(), true) },
      ]
    }

    const rightActions = (): DialogAction[] => {
      if (status() === "error") return [{ title: copy.retry, key: "enter", run: () => start(activeMode(), true) }]
      if (status() === "ready") return [{ title: copy.replace, key: "enter", run: () => applyResult(result()) }]
      if (status() === "editing") return [{ title: copy.replace, key: "ctrl+r", run: () => applyResult(currentText()) }]
      return []
    }

    const tabBar = () => (
      <box
        flexDirection="row"
        justifyContent="space-between"
        gap={2}
        flexShrink={0}
        marginLeft={narrow() ? -2 : -4}
        marginRight={narrow() ? -2 : -4}
        paddingLeft={narrow() ? 2 : 4}
        paddingRight={narrow() ? 2 : 4}
        backgroundColor={dialog.background.raised.base}
      >
        <box flexDirection="row" gap={narrow() ? 1 : 2} flexShrink={1}>
          <For each={OPTIMIZE_MODES}>
            {(item) => {
              const selected = () => activeMode() === item.mode
              const cached = () => cachedModes().includes(item.mode)
              return (
                <text
                  onMouseUp={() => switchMode(item.mode)}
                  wrapMode="none"
                  flexShrink={0}
                  fg={selected() ? dialog.text.formfield.focused : dialog.text.muted}
                  attributes={selected() ? TextAttributes.BOLD | TextAttributes.UNDERLINE : 0}
                >
                  {narrow() ? item.icon : `${item.icon} ${item.tab}${!selected() && cached() ? " ·" : ""}`}
                </text>
              )
            }}
          </For>
        </box>
        <text fg={dialog.text.muted} wrapMode="none" flexShrink={0}>
          tab
        </text>
      </box>
    )

    const modeBanner = () => (
      <Show
        when={showAvatar()}
        fallback={
          <box flexDirection="column" flexShrink={0}>
            <text fg={dialog.text.base} attributes={TextAttributes.BOLD} wrapMode="none" truncate>
              {active().title}
            </text>
            <Show when={!narrow()}>
              <text fg={dialog.text.muted} wrapMode="none" truncate>
                {active().detail}
              </text>
            </Show>
          </box>
        }
      >
        <box flexDirection="row" gap={2} height={AVATAR_HEIGHT} flexShrink={0}>
          <image
            id="ocboom.dialog.avatar"
            source={avatarImage(context.renderer, activeMode(), dialog.background.base)}
            width={AVATAR_WIDTH}
            height={AVATAR_HEIGHT}
            fit="fit"
            flexShrink={0}
          />
          <box flexDirection="column" justifyContent="center" flexGrow={1} minWidth={0} height={AVATAR_HEIGHT}>
            <text fg={dialog.text.base} attributes={TextAttributes.BOLD} wrapMode="none" truncate>
              {active().title}
            </text>
            <text fg={dialog.text.muted} wrapMode="none" truncate>
              {active().detail}
            </text>
          </box>
        </box>
      </Show>
    )

    return (
      <DialogBody context={context} narrow={narrow()}>
        <DialogHeader
          context={context}
          title={title()}
          close={() => (status() === "editing" ? leaveEdit() : close())}
        />
        <Show when={status() !== "editing"}>
          {tabBar()}
          {modeBanner()}
        </Show>
        <Switch>
          <Match when={status() === "loading"}>
            <DialogPanel borderColor={dialog.text.formfield.focused}>
              <text fg={dialog.text.muted} wrapMode="none" truncate>
                {`${active().status(elapsed())}${modelName() ? ` · ${modelName()}` : ""}`}
              </text>
            </DialogPanel>
          </Match>
          <Match when={status() === "error"}>
            <DialogPanel borderColor={dialog.text.feedback.error.base}>
              <text fg={dialog.text.feedback.error.base}>{error()}</text>
            </DialogPanel>
          </Match>
          <Match when={status() === "ready"}>
            <DialogScrollText
              context={context}
              text={result()}
              height={Math.max(
                1,
                Math.min(MAX_PREVIEW_LINES, dimensions().height - (narrow() ? 22 : showAvatar() ? 19 : 17), lines()),
              )}
              onRef={(node) => (scroll = node)}
              onLines={setLines}
            />
            <text fg={dialog.text.muted} wrapMode="none" truncate>
              {metadata()}
            </text>
          </Match>
          <Match when={status() === "editing"}>
            <DialogTextarea
              context={context}
              initialValue={untrack(result)}
              height={Math.max(
                MIN_EDITOR_ROWS,
                Math.min(rows() + 1, MAX_EDITOR_ROWS, dimensions().height - (narrow() ? 20 : 15)),
              )}
              focusEnd
              onRef={(node) => (body = node)}
              onReady={(node) => setRows(node.virtualLineCount)}
              onContentChange={(node) => {
                setResult(node.plainText)
                setRows(node.virtualLineCount)
              }}
            />
            <text fg={dialog.text.muted} wrapMode="none" truncate>
              {metadata()}
            </text>
          </Match>
        </Switch>
        <DialogFooter context={context} narrow={narrow()} left={leftActions()} right={rightActions()} />
      </DialogBody>
    )
  })
}

function formatError(reason: unknown) {
  if (reason instanceof Error && reason.message === "empty") return copy.optimizeEmpty
  if (reason instanceof Error) {
    const first = reason.message.split("\n")[0]?.trim()
    if (first) return first.slice(0, ERROR_SUMMARY_MAX_CHARS)
  }
  return copy.optimizeError
}

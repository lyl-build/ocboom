import type { Context } from "@opencode/plugin/tui/context"
import { TextAttributes, type ScrollBoxRenderable, type TextareaRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createSignal, For, Match, onCleanup, onMount, Show, Switch, untrack } from "solid-js"
import { avatarImage, supportsGraphics } from "./avatar"
import type { Snapshot } from "./composer"
import { copy } from "./copy"
import { DialogBody, DialogFooter, DialogHeader, closeOnAbort, type DialogAction } from "./dialog"
import type { Library } from "./library"
import { generateOptimizedPrompt, prepareOptimizeInput, type OptimizeMode } from "./optimize"

const MODES = [
  {
    mode: "clarify" as const,
    icon: "✨",
    tab: copy.clarifyTab,
    detail: copy.optimizeDetail,
    title: copy.optimizeTitle,
    status: copy.optimizingStatus,
  },
  {
    mode: "deeper" as const,
    icon: "🔬",
    tab: copy.deeperTab,
    detail: copy.deepenDetail,
    title: copy.deepenTitle,
    status: copy.deepeningStatus,
  },
  {
    mode: "ambitious" as const,
    icon: "🚀",
    tab: copy.ambitiousTab,
    detail: copy.ambitiousDetail,
    title: copy.ambitiousTitle,
    status: copy.escalatingStatus,
  },
  {
    mode: "rage" as const,
    icon: "🤬",
    tab: copy.rageTab,
    detail: copy.rageDetail,
    title: copy.rageTitle,
    status: copy.ragingStatus,
  },
] as const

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
    const narrow = () => dimensions().width < 60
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
    const [rows, setRows] = createSignal(3)
    const cache = new Map<OptimizeMode, string>()
    let scroll: ScrollBoxRenderable
    let body: TextareaRenderable | undefined

    const active = () => MODES.find((item) => item.mode === activeMode())!
    const modelName = () => context.ui.model.current()?.modelID
    const showAvatar = () =>
      graphics() && dimensions().width >= 80 && dimensions().height >= 24 && status() !== "editing"

    const start = (targetMode = activeMode(), force = false) => {
      stopRequest()
      if (signal.aborted) return
      if (!force) {
        const cached = cache.get(targetMode)
        if (cached !== undefined) {
          setError("")
          setResult(cached)
          setLines(cached.split("\n").length)
          setStatus("ready")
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
          cache.set(targetMode, text)
          setCachedModes([...cache.keys()])
          setResult(text)
          setLines(text.split("\n").length)
          setStatus("ready")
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
      const index = MODES.findIndex((item) => item.mode === activeMode())
      switchMode(MODES[(index + delta + MODES.length) % MODES.length].mode)
    }

    const close = () => {
      stopRequest()
      context.ui.dialog.clear()
    }

    const applyResult = (text: string) => {
      if (!text.trim()) {
        context.ui.toast.show({ title: copy.brand, message: copy.optimizeEmpty, variant: "warning" })
        return
      }
      stopRequest()
      context.ui.dialog.clear()
      queueMicrotask(() => apply(target, text))
    }

    const save = () => {
      const state = status()
      if (saving() || (state !== "ready" && state !== "editing")) return
      const text = state === "editing" ? (body?.plainText ?? result()) : result()
      if (state === "editing") setResult(text)
      if (!text.trim()) {
        context.ui.toast.show({ title: copy.brand, message: copy.emptyText, variant: "warning" })
        return
      }
      setSaving(true)
      void library
        .save({ text })
        .then(
          (outcome) => {
            if (signal.aborted) return
            if (outcome.status === "empty")
              return context.ui.toast.show({ title: copy.brand, message: copy.emptyText, variant: "warning" })
            if (outcome.status === "duplicate")
              return context.ui.toast.show({ title: copy.brand, message: copy.duplicate })
            if (outcome.status === "conflict")
              return context.ui.toast.show({ title: copy.brand, message: copy.conflict, variant: "warning" })
            context.ui.toast.show({ title: copy.brand, message: copy.saved })
          },
          () => {
            if (!signal.aborted) context.ui.toast.show({ title: copy.brand, message: copy.failed, variant: "error" })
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
      const edited = body?.plainText ?? result()
      cache.set(activeMode(), edited)
      setCachedModes([...cache.keys()])
      setResult(edited)
      setLines(edited.split("\n").length)
      setStatus("ready")
    }

    context.keymap.layer(() => ({
      mode: "modal",
      priority: 1000,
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
        {
          bind: "ctrl+r",
          enabled: status() === "editing",
          run: () => applyResult(body?.plainText ?? result()),
        },
        { bind: "ctrl+e", enabled: status() === "ready", run: enterEdit },
        { bind: "ctrl+s", enabled: status() === "ready" || status() === "editing", run: save },
        {
          bind: "escape",
          run: () => (status() === "editing" ? leaveEdit() : close()),
        },
      ],
    }))

    onMount(() => start(mode))

    const title = () => {
      if (status() === "error") return copy.optimizeFailed
      if (status() === "editing") return copy.editPrompt
      return copy.optimizeDialogTitle
    }

    const metadata = () => {
      const current = status() === "editing" ? (body?.plainText ?? result()) : result()
      const model = modelName()
      return [
        copy.lines(current.split("\n").length),
        copy.chars(Array.from(current).length),
        ...(prepared.attachments.length ? [copy.attachmentsKept(prepared.attachments.length)] : []),
        ...(model ? [model] : []),
      ].join(" · ")
    }

    const leftActions = (): DialogAction[] => {
      if (status() === "loading") return [{ title: copy.cancel, key: "esc", run: close }]
      if (status() === "error") return [{ title: copy.close, key: "esc", run: close }]
      if (status() === "editing")
        return [
          { title: copy.back, key: "esc", run: leaveEdit },
          { title: saving() ? copy.saving : copy.save, key: saving() ? undefined : "ctrl+s", run: save, disabled: saving() },
        ]
      return [
        { title: copy.discardResult, key: "esc", run: close },
        { title: copy.edit, key: "ctrl+e", run: enterEdit },
        { title: saving() ? copy.saving : copy.save, key: saving() ? undefined : "ctrl+s", run: save, disabled: saving() },
        { title: copy.regenerate, key: "r", run: () => start(activeMode(), true) },
      ]
    }

    const rightActions = (): DialogAction[] => {
      if (status() === "error") return [{ title: copy.retry, key: "enter", run: () => start(activeMode(), true) }]
      if (status() === "ready") return [{ title: copy.replace, key: "enter", run: () => applyResult(result()) }]
      if (status() === "editing")
        return [{ title: copy.replace, key: "ctrl+r", run: () => applyResult(body?.plainText ?? result()) }]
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
          <For each={MODES}>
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
        <box flexDirection="row" gap={2} height={4} flexShrink={0}>
          <image
            id="ocboom.dialog.avatar"
            source={avatarImage(context.renderer, activeMode(), dialog.background.base)}
            width={10}
            height={4}
            fit="fit"
            flexShrink={0}
          />
          <box flexDirection="column" justifyContent="center" flexGrow={1} minWidth={0} height={4}>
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
            <box
              border={["left"]}
              borderStyle="heavy"
              borderColor={dialog.text.formfield.focused}
              paddingLeft={1}
              flexShrink={0}
            >
              <text fg={dialog.text.muted} wrapMode="none" truncate>
                {`${active().status(elapsed())}${modelName() ? ` · ${modelName()}` : ""}`}
              </text>
            </box>
          </Match>
          <Match when={status() === "error"}>
            <box
              border={["left"]}
              borderStyle="heavy"
              borderColor={dialog.text.feedback.error.base}
              paddingLeft={1}
              flexShrink={0}
            >
              <text fg={dialog.text.feedback.error.base}>{error()}</text>
            </box>
          </Match>
          <Match when={status() === "ready"}>
            <box
              border={["left"]}
              borderStyle="heavy"
              borderColor={dialog.text.formfield.focused}
              paddingLeft={1}
              flexShrink={0}
            >
              <scrollbox
                ref={(node) => (scroll = node)}
                height={Math.max(1, Math.min(18, dimensions().height - (narrow() ? 22 : showAvatar() ? 19 : 17), lines()))}
              >
                <text
                  ref={(node) => {
                    const sync = () => setLines(node.virtualLineCount)
                    node.on("line-info-change", sync)
                    onCleanup(() => node.off("line-info-change", sync))
                  }}
                  fg={dialog.text.base}
                >
                  {result()}
                </text>
              </scrollbox>
            </box>
            <text fg={dialog.text.muted} wrapMode="none" truncate>
              {metadata()}
            </text>
          </Match>
          <Match when={status() === "editing"}>
            <EditTextarea
              initial={untrack(result)}
              rows={rows()}
              heightLimit={dimensions().height - (narrow() ? 20 : 15)}
              textColor={dialog.text.base}
              backgroundColor={dialog.background.base}
              borderColor={dialog.text.formfield.focused}
              placeholderColor={dialog.text.muted}
              onReady={(node) => {
                body = node
                setRows(node.virtualLineCount)
              }}
              onChange={(node) => {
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

function EditTextarea(props: {
  initial: string
  rows: number
  heightLimit: number
  textColor: ReturnType<Context["theme"]["surface"]>["text"]["base"]
  backgroundColor: ReturnType<Context["theme"]["surface"]>["background"]["base"]
  borderColor: ReturnType<Context["theme"]["surface"]>["text"]["formfield"]["focused"]
  placeholderColor: ReturnType<Context["theme"]["surface"]>["text"]["muted"]
  onReady: (node: TextareaRenderable) => void
  onChange: (node: TextareaRenderable) => void
}) {
  let node: TextareaRenderable
  onMount(() => {
    node.focus()
    node.gotoBufferEnd()
    props.onReady(node)
  })
  return (
    <box border={["left"]} borderStyle="heavy" borderColor={props.borderColor} paddingLeft={1} flexShrink={0}>
      <textarea
        ref={(value) => (node = value)}
        initialValue={props.initial}
        placeholder={copy.placeholder}
        placeholderColor={props.placeholderColor}
        height={Math.max(3, Math.min(props.rows + 1, 14, props.heightLimit))}
        onContentChange={() => props.onChange(node)}
        onSizeChange={() => props.onChange(node)}
        textColor={props.textColor}
        focusedTextColor={props.textColor}
        backgroundColor={props.backgroundColor}
        focusedBackgroundColor={props.backgroundColor}
      />
    </box>
  )
}

function formatError(reason: unknown) {
  if (reason instanceof Error && reason.message === "empty") return copy.optimizeEmpty
  if (reason instanceof Error) {
    const first = reason.message.split("\n")[0]?.trim()
    if (first) return first.slice(0, 160)
  }
  return copy.optimizeError
}

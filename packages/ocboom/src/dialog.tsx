import type { Context } from "@opencode/plugin/tui/context"
import type { RGBA, ScrollBoxRenderable, TextareaRenderable } from "@opentui/core"
import type { JSX } from "@opentui/solid"
import { For, onCleanup, onMount, Show } from "solid-js"
import { copy } from "./copy"

export type DialogAction = { title: string; key?: string; run: () => void; disabled?: boolean }

export const NARROW_DIALOG_WIDTH = 60
export const MODAL_PRIORITY = 1000

// Custom dialogs mirror the host's default dialog chrome: plain title, 4-column inset (2 when narrow), no top padding of their own.
export function DialogBody(props: { context: Context; narrow: boolean; children: JSX.Element }) {
  return (
    <box
      paddingLeft={props.narrow ? 2 : 4}
      paddingRight={props.narrow ? 2 : 4}
      gap={1}
      backgroundColor={props.context.theme.surface("dialog").background.base}
    >
      {props.children}
    </box>
  )
}

export function DialogHeader(props: { context: Context; title: string; close: () => void }) {
  const dialog = props.context.theme.surface("dialog")
  return (
    <box flexDirection="row" justifyContent="space-between" gap={2} flexShrink={0}>
      <text fg={dialog.text.base} wrapMode="none" truncate>
        {props.title}
      </text>
      <text onMouseUp={props.close} fg={dialog.text.muted} flexShrink={0}>
        esc
      </text>
    </box>
  )
}

export function DialogPanel(props: { borderColor: RGBA; children: JSX.Element }) {
  return (
    <box border={["left"]} borderStyle="heavy" borderColor={props.borderColor} paddingLeft={1} flexShrink={0}>
      {props.children}
    </box>
  )
}

export function DialogScrollText(props: {
  context: Context
  text: string
  height: number
  onRef: (node: ScrollBoxRenderable) => void
  onLines: (count: number) => void
}) {
  const dialog = props.context.theme.surface("dialog")
  return (
    <DialogPanel borderColor={dialog.text.formfield.focused}>
      <scrollbox ref={props.onRef} height={props.height}>
        <text
          ref={(node) => {
            const sync = () => props.onLines(node.virtualLineCount)
            node.on("line-info-change", sync)
            onCleanup(() => node.off("line-info-change", sync))
          }}
          fg={dialog.text.base}
        >
          {props.text}
        </text>
      </scrollbox>
    </DialogPanel>
  )
}

export function DialogTextarea(props: {
  context: Context
  initialValue: string
  height: number
  focusEnd?: boolean
  onRef?: (node: TextareaRenderable) => void
  onReady?: (node: TextareaRenderable) => void
  onContentChange: (node: TextareaRenderable) => void
  onSizeChange?: (node: TextareaRenderable) => void
}) {
  const dialog = props.context.theme.surface("dialog")
  let node: TextareaRenderable
  onMount(() => {
    node.focus()
    if (props.focusEnd) node.gotoBufferEnd()
    props.onReady?.(node)
  })
  return (
    <DialogPanel borderColor={dialog.text.formfield.focused}>
      <textarea
        ref={(value) => {
          node = value
          props.onRef?.(value)
        }}
        initialValue={props.initialValue}
        placeholder={copy.placeholder}
        placeholderColor={dialog.text.muted}
        height={props.height}
        onContentChange={() => props.onContentChange(node)}
        onSizeChange={() => (props.onSizeChange ?? props.onContentChange)(node)}
        textColor={dialog.text.base}
        focusedTextColor={dialog.text.base}
        backgroundColor={dialog.background.base}
        focusedBackgroundColor={dialog.background.base}
      />
    </DialogPanel>
  )
}

export function DialogFooter(props: { context: Context; narrow: boolean; left: DialogAction[]; right: DialogAction[] }) {
  const dialog = props.context.theme.surface("dialog")
  const group = (actions: DialogAction[]) => (
    <box flexDirection={props.narrow ? "column" : "row"} gap={props.narrow ? 0 : 2} flexShrink={0}>
      <For each={actions}>
        {(action) => (
          <text onMouseUp={() => !action.disabled && action.run()} wrapMode="none" flexShrink={0}>
            <Show when={action.key}>
              <span style={{ fg: action.disabled ? dialog.text.muted : dialog.text.base }}>
                {action.key?.toLowerCase()}
              </span>
            </Show>
            <span style={{ fg: dialog.text.muted }}>{`${action.key ? " " : ""}${action.title.toLowerCase()}`}</span>
          </text>
        )}
      </For>
    </box>
  )
  // The band bleeds to the dialog edges like the host footer; primary actions sit on the right.
  return (
    <box
      flexDirection={props.narrow ? "column" : "row"}
      justifyContent="space-between"
      flexShrink={0}
      marginLeft={props.narrow ? -2 : -4}
      marginRight={props.narrow ? -2 : -4}
      paddingLeft={props.narrow ? 2 : 4}
      paddingRight={props.narrow ? 2 : 4}
      paddingTop={1}
      paddingBottom={1}
      backgroundColor={dialog.background.raised.high}
    >
      {group(props.left)}
      {group(props.right)}
    </box>
  )
}

export function closeOnAbort(context: Context, signal: AbortSignal) {
  const close = () => context.ui.dialog.clear()
  signal.addEventListener("abort", close, { once: true })
  return () => signal.removeEventListener("abort", close)
}

export function withAbortClose<T>(context: Context, signal: AbortSignal, pending: Promise<T>) {
  const stop = closeOnAbort(context, signal)
  return pending.finally(stop)
}

export function showToast(context: Pick<Context, "ui">, message: string, variant?: "warning" | "error") {
  context.ui.toast.show(variant ? { title: copy.brand, message, variant } : { title: copy.brand, message })
}

export function textStats(text: string) {
  return [copy.lines(text.split("\n").length), copy.chars(Array.from(text).length)]
}

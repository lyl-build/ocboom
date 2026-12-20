import type { Context } from "@opencode/plugin/tui/context"
import type { Snapshot } from "./composer"
import { copy } from "./copy"

export type OptimizeMode = "clarify" | "deeper" | "ambitious" | "rage"

export const OPTIMIZE_MODES = [
  {
    mode: "clarify" as const,
    id: "optimize:clarify",
    icon: "✨",
    tab: copy.clarifyTab,
    title: copy.optimizeTitle,
    detail: copy.optimizeDetail,
    source: "",
    status: copy.optimizingStatus,
    commandId: "ocboom.optimize",
    commandTitle: copy.optimizeCurrent,
  },
  {
    mode: "deeper" as const,
    id: "optimize:deeper",
    icon: "🔬",
    tab: copy.deeperTab,
    title: copy.deepenTitle,
    detail: copy.deepenDetail,
    source: copy.deepenSource,
    status: copy.deepeningStatus,
    commandId: "ocboom.deepen",
    commandTitle: copy.deepenCurrent,
  },
  {
    mode: "ambitious" as const,
    id: "optimize:ambitious",
    icon: "🚀",
    tab: copy.ambitiousTab,
    title: copy.ambitiousTitle,
    detail: copy.ambitiousDetail,
    source: copy.ambitiousSource,
    status: copy.escalatingStatus,
    commandId: "ocboom.ambitious",
    commandTitle: copy.ambitiousCurrent,
  },
  {
    mode: "rage" as const,
    id: "optimize:rage",
    icon: "🤬",
    tab: copy.rageTab,
    title: copy.rageTitle,
    detail: copy.rageDetail,
    source: copy.rageSource,
    status: copy.ragingStatus,
    commandId: "ocboom.rage",
    commandTitle: copy.rageCurrent,
  },
] as const

export type OptimizeModeSpec = (typeof OPTIMIZE_MODES)[number]

const HOME_GENERATE_MAX_RETRIES = 2
const HOME_GENERATE_RETRY_BASE_MS = 250

export function detectBoom(
  text: string,
  cursor: number,
  marks: readonly { start: number; end: number; pasted?: string }[] = [],
) {
  const before = text.slice(0, cursor)
  const match = /\s+boom$/i.exec(before)
  if (!match) return
  const bodyEnd = before.slice(0, match.index).trimEnd().length
  if (!bodyEnd || marks.some((mark) => mark.end > bodyEnd && mark.start < cursor)) return
  // Allow re-triggering boom right above bottom-tray attachments left below the cursor after applyOptimized.
  if (cursor < text.length && !hasOnlyTrailingAttachments(text, cursor, marks)) return
  return { bodyEnd, triggerStart: bodyEnd, triggerEnd: cursor }
}

function hasOnlyTrailingAttachments(
  text: string,
  cursor: number,
  marks: readonly { start: number; end: number; pasted?: string }[],
) {
  const trailing = marks
    .filter((mark) => mark.start >= cursor && mark.pasted === undefined)
    .toSorted((a, b) => a.start - b.start)
  if (!trailing.length) return false
  const onlyAttachments = trailing.every(
    (mark, index) => !text.slice(index ? trailing[index - 1].end : cursor, mark.start).trim(),
  )
  return onlyAttachments && !text.slice(trailing.at(-1)!.end).trim()
}

export function prepareOptimizeInput(saved: Snapshot, stripBoom: boolean) {
  const hit = stripBoom ? detectBoom(saved.text, saved.cursor, saved.marks) : undefined
  const bodyEnd = hit ? hit.bodyEnd : saved.text.length
  const pasted = saved.marks
    .filter((mark) => mark.pasted !== undefined && mark.end <= bodyEnd)
    .toSorted((a, b) => b.start - a.start)
  const draft = pasted
    .reduce(
      (text, mark) => text.slice(0, mark.start) + (mark.pasted ?? "") + text.slice(mark.end),
      saved.text.slice(0, bodyEnd),
    )
    .trim()
  const attachments = saved.marks
    .filter((mark) => mark.pasted === undefined && (mark.end <= bodyEnd || (hit !== undefined && mark.start >= hit.triggerEnd)))
    .toSorted((a, b) => a.start - b.start)
    .map((mark) => saved.text.slice(mark.start, mark.end))
  return { draft, attachments, bodyEnd }
}

export function buildOptimizerPrompt(mode: OptimizeMode, draft: string, attachments: readonly string[]) {
  const tag = draftTag(draft)
  const shared = {
    tag,
    noExecute: `- Do NOT answer, solve, execute the task in <${tag}>, or call any tools (no file reads, searches, or commands). Respond in plain text ONLY by rewriting the prompt itself.`,
    grounded:
      "- Stay grounded in reality: never fabricate non-existent file paths, symbols, APIs, or commands. Produce a ready-to-send prompt with ZERO placeholders (no `[insert ...]`, `{...}`, or blanks).",
    language: `- Write the rewritten prompt (including any headings) strictly in the language of <${tag}>, keeping natural mixed technical terms—never switch to English just because these instructions are in English.`,
    attachments: attachments.length
      ? [
          `- Refer to every attachment in <attached_references> explicitly by its path or label (e.g., \`src/foo.ts\`, \`[Image #1]\`) instead of positional pronouns like "the file above" or "this image", since attachment chips will remain at the bottom of the message. Do not append a duplicate list of raw \`@\` mentions.`,
        ]
      : [],
  }
  const referenceBlock = attachments.length ? `\n\n<attached_references>\n${attachments.join("\n")}\n</attached_references>` : ""
  return `${modePrompt(mode, shared)}\n\n<${tag}>\n${draft}\n</${tag}>${referenceBlock}`
}

export function parseOptimizerOutput(raw: string) {
  const cleaned = raw.replace(/<(?:analysis|thinking)>[\s\S]*?<\/(?:analysis|thinking)>/gi, "")
  const matches = [...cleaned.matchAll(/<rewritten_prompt>([\s\S]*?)<\/rewritten_prompt>/gi)]
  if (matches.length) return matches.at(-1)![1].trim()
  const opened = /<rewritten_prompt>/i.exec(cleaned)
  if (opened) return cleaned.slice(opened.index + opened[0].length).trim()
  const trimmed = cleaned.trim()
  const fenced = /^```[^\n]*\n([\s\S]*?)\n```$/.exec(trimmed)
  return (fenced ? fenced[1] : trimmed).trim()
}

export async function generateOptimizedPrompt(
  context: Pick<Context, "client" | "ui">,
  input: { sessionID?: string; mode: OptimizeMode; draft: string; attachments: readonly string[] },
  signal: AbortSignal,
) {
  const prompt = buildOptimizerPrompt(input.mode, input.draft, input.attachments)
  const primary = input.sessionID
    ? await context.client.session.generate({ sessionID: input.sessionID, prompt }, { signal })
    : await generateAtHome(context, prompt, signal)
  // Coding models inside a Build session can occasionally emit a tool call instead of text, causing
  // session.generate to return raw empty text; fall back once to tool-free generateAtHome.
  const canFallback =
    Boolean(input.sessionID) &&
    !primary.text.trim() &&
    !signal.aborted &&
    typeof context.client.experimental?.generate?.text === "function"
  const response = canFallback ? await generateAtHome(context, prompt, signal) : primary
  const result = parseOptimizerOutput(response.text)
  if (!result) throw new Error("empty")
  return result
}

async function generateAtHome(context: Pick<Context, "client" | "ui">, prompt: string, signal: AbortSignal) {
  const selected = context.ui.model.current()
  const input = {
    prompt,
    ...(selected
      ? {
          model: {
            id: selected.modelID,
            providerID: selected.providerID,
            ...(selected.variant ? { variant: selected.variant } : {}),
          },
        }
      : {}),
  }
  const attempt = (index: number): Promise<{ text: string }> =>
    context.client.experimental.generate.text(input, { signal }).catch(async (reason: unknown) => {
      // The first experimental.generate.text call lazily boots the server's base config location and can race async provider/model loading.
      if (
        !selected ||
        signal.aborted ||
        index >= HOME_GENERATE_MAX_RETRIES ||
        !(reason instanceof Error) ||
        !/\b(?:model|provider)\s+not\s+found\b/i.test(reason.message)
      )
        throw reason
      await wait(HOME_GENERATE_RETRY_BASE_MS * (index + 1), signal)
      return attempt(index + 1)
    })
  return attempt(0)
}

function wait(ms: number, signal: AbortSignal) {
  if (signal.aborted) return Promise.reject(signal.reason)
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", aborted)
      resolve()
    }, ms)
    const aborted = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    signal.addEventListener("abort", aborted, { once: true })
  })
}

function draftTag(draft: string) {
  let index = 0
  let tag = "user_draft"
  while (draft.includes(`</${tag}>`)) tag = `user_draft_${++index}`
  return tag
}

const ANALYSIS_OUTPUT_FORMAT = [
  "",
  "Output format:",
  "<analysis>",
  "...",
  "</analysis>",
  "<rewritten_prompt>",
  "...",
  "</rewritten_prompt>",
]

type SharedPromptRules = {
  tag: string
  noExecute: string
  grounded: string
  language: string
  attachments: readonly string[]
}

function modePrompt(mode: OptimizeMode, rules: SharedPromptRules) {
  if (mode === "clarify")
    return [
      `You are a prompt editor. Rewrite the user's rough draft inside <${rules.tag}> into a clear, well-structured prompt that the user will send to an AI assistant next.`,
      "",
      "Critical rules:",
      rules.noExecute,
      "- Stay strictly faithful to the user's intent. Remove rambling, repetition, and filler, while preserving every real requirement, constraint, edge case, code snippet, error detail, and preference.",
      "- Use precise technical terminology where it accurately names what the user described in colloquial words, without introducing unrequested concepts.",
      `- If the conversation history gives concrete meaning to back-references in <${rules.tag}> (such as "that bug" or "the previous approach"), make those references clear without inventing new facts.`,
      "- Do NOT inflate scope, add unrequested features, or fabricate file paths, symbols, APIs, or commands that were not mentioned or established in context.",
      "- Match structure to complexity: use concise headings or bullet points (e.g., goal, context/scope, constraints, verification) when the draft is long or multi-part, and stay compact for short drafts.",
      "- Produce a ready-to-send prompt with ZERO placeholders (no `[insert ...]`, `{...}`, or blanks).",
      rules.language,
      ...rules.attachments,
      "",
      "Output ONLY the rewritten prompt wrapped inside <rewritten_prompt>...</rewritten_prompt>, with no extra commentary outside the tags.",
    ].join("\n")
  if (mode === "deeper")
    return [
      `You are a prompt editor. Rewrite the user's rough draft inside <${rules.tag}> into a deeper—not broader—version of the same task that the user will send to an AI assistant next.`,
      "",
      "Critical rules:",
      rules.noExecute,
      "- Make the task DEEPER, not BIGGER: increase analytical rigor, primary-source grounding, and verification quality WITHOUT expanding scope, adding unrequested features, or turning it into a bloated checklist.",
      `- Stay faithful to every explicit goal, boundary, and constraint in <${rules.tag}> (and concrete back-references from the current conversation if present).`,
      "- Use precise technical terminology where it accurately names what the user described.",
      "- Stay grounded in reality: never fabricate non-existent files, symbols, APIs, datasets, or commands. For codebase tasks, instruct the assistant to inspect actual local files, logs, or configs directly; if needed raw material or access might be missing, instruct the assistant to state what is missing instead of guessing.",
      "- Where a technical choice can be settled by a quick local test, prototype, or benchmark, instruct the assistant to run the experiment and recommend based on evidence; reserve only product or preference choices for the user.",
      "- Produce a ready-to-send prompt with ZERO placeholders (no `[insert ...]`, `{...}`, or blanks).",
      rules.language,
      ...rules.attachments,
      "",
      `Before rewriting, briefly work through these 4 points (in the language of <${rules.tag}>) inside <analysis>...</analysis>:`,
      `1. What a top professional in this field would do here that <${rules.tag}> did not ask for.`,
      "2. The rawest, undigested material they would start from instead of pre-digested summaries or guesses.",
      "3. The concrete methods, diagnostics, or tools they would use (grounded in real tools applicable to this environment).",
      "4. What independent check—other than the assistant or the user eyeballing the output—proves the result is right.",
      "",
      'Then write the final rewritten prompt inside <rewritten_prompt>...</rewritten_prompt> so it directly, concisely, and precisely asks for those things. Do not mention "the 4 points" or include meta-commentary inside <rewritten_prompt>.',
      ...ANALYSIS_OUTPUT_FORMAT,
    ].join("\n")
  if (mode === "ambitious")
    return [
      `You are a prompt editor. Rewrite the user's rough draft inside <${rules.tag}> into a prompt that feels a little delusional—bold, first-principles, and concrete enough to break the AI assistant out of timid incremental patches.`,
      "",
      "The spirit to channel (do NOT copy these examples verbatim unless they genuinely fit the task):",
      '- "make this 100x faster"',
      '- "delete half the codebase without breaking anything"',
      '- "turn every bug we\'ve ever fixed into a property test"',
      '- "find all implicit invariants, formally prove them or find counterexamples"',
      "",
      "Critical rules:",
      rules.noExecute,
      `- Keep the user's core problem, concrete conversation back-references, and explicit constraints intact, but push the ambition on that SAME task past what any local band-aid can achieve—matching the task's real axis (for performance: eliminate work scaling with total size and prove an order-of-magnitude leap on a realistic heavy workload; for complexity: cut half the layers or code from first principles with zero regressions; for bugs/correctness: wipe out the entire bug class with property tests or formal invariants and counterexamples). Never invent absurd benchmarks that cannot actually run locally.`,
      '- Lead immediately with the audacious demand. Never soften it with hedging words ("try to", "if possible", "where feasible", "as much as possible") and never give the assistant an upfront escape hatch (do not say "if you can\'t reach it, just report why").',
      "- Pair the bold demand with a tight, uncheatable mechanical reality check—just a crisp clause or 1–2 short lines (real benchmark numbers, property tests, invariant proof, or zero-regression test suite; never trust self-reported claims). Never let verification boilerplate overshadow the delusional goal.",
      "- Keep the rewritten prompt short, electric, and punchy—like an unforgettable engineering dare, NOT a bloated multi-section spec or QA checklist.",
      rules.grounded,
      rules.language,
      ...rules.attachments,
      "",
      `Before rewriting, briefly note inside <analysis>...</analysis> (in the language of <${rules.tag}>):`,
      `1. The timid, modest patch <${rules.tag}> is currently asking for.`,
      `2. The "a little delusional" first-principles version of that exact task—and the single uncheatable mechanical check that proves it worked.`,
      "",
      "Then output ONLY that bold, tight, ready-to-send prompt inside <rewritten_prompt>...</rewritten_prompt>, with no meta-commentary inside or outside the tags.",
      ...ANALYSIS_OUTPUT_FORMAT,
    ].join("\n")
  return [
    `You are a prompt editor. Rewrite the user's rough draft inside <${rules.tag}> into a raw, rapid-fire "Swarm it! Zerg it!" vibe-coding prompt—channeling xQc's viral live-stream voice-to-text rants at AI coding agents—that the user can send straight to an AI coding assistant next.`,
    "",
    "The voice & instincts to channel (absorb the spoken cadence; do NOT force every line verbatim into every output):",
    '- "Stop thinking and start doing, man—my job is to write a slop prompt, your job is to execute."',
    '- "Don\'t worry about the tokens—don\'t just swarm it, ZERG it! Open up a bunch of subagents and start macrotasking this hard."',
    '- "If what\'s in there right now is janky trash, rip it out and rebuild it clean."',
    '- "Everybody mega cook, make no mistakes, and get back to work before I get really mad."',
    "",
    "Critical rules:",
    rules.noExecute,
    `- Keep 100% of the real technical substance intact: preserve every concrete goal, constraint, error detail, file path, symbol, code snippet, and conversation back-reference that IS in <${rules.tag}> so the rewritten prompt ships the exact right fix.`,
    "- ANTI-MICROMANAGEMENT: do NOT lecture the assistant on low-level implementation details, algorithms, or jargon that the user did not mention. xQc never tells the model how to code—he sets the blunt outcome and feel bar, tells the agent to stop overthinking and stop asking questions, and puts 100% of the engineering ownership on the agent.",
    "- SPOKEN RANT FORMAT ONLY (critical!): write as 1–2 tight, punchy, stream-of-consciousness spoken paragraphs (roughly 70–140 words total), like unfiltered voice-to-text—short impatient sentences, rhetorical disbelief, rapid-fire urgency. NEVER output numbered lists, bullet points, Markdown headings, bold role labels (like `Agent A (Render):`), or PM-style task breakdowns.",
    '- Command Swarm / Zerg / Macrotasking in natural speech: tell the agent not to worry about token cost and to swarm / zerg the problem (10x the effort)—opening up subagents to macrotask the concrete fronts of THIS task (weave the specific fronts naturally into speech, e.g., "don\'t just swarm it, zerg it—hit the lag, hit the sync, test it live"; if the task is truly tiny, tell it to lock in and blast through + verify). NEVER echo meta-instructions like "only if it splits into independent fronts".',
    '- Zero sunk-cost attachment & live playtest proof ("make no mistakes"): tell it to rip out any janky half-baked patch and rebuild clean, and to actually run/playtest the real scenario live before reporting back—never accept "theoretically fixed" slop.',
    '- Close with ONE sharp, authentic xQc-style closer naturally localized to the draft\'s language (e.g., mega cook / make no mistakes / back to work before I get really mad / firing everybody and swapping models). NEVER use generic corporate emergency clichés (no "ALL HANDS", "THIS IS NOT A DRILL", "全员注意") and NO emoji spam.',
    "- Keep it strictly safe and universally runnable: NO explicit profanity spam, slurs, harassment, or real-world threats, and NEVER invent destructive commands (such as deleting repos, wiping files, force-pushing, or skipping tests) that the user did not ask for.",
    rules.grounded,
    rules.language,
    ...rules.attachments,
    "",
    `Before rewriting, briefly note inside <analysis>...</analysis> (in the language of <${rules.tag}>):`,
    `1. The exact goals, hard constraints, and live verification bar in <${rules.tag}> (using only technical terms the user/context actually mentioned).`,
    "2. Which concrete fronts of this task to tell the agent to swarm in natural spoken prose—with zero bullet lists or PM labels.",
    "",
    "Then output ONLY that raw, spoken-style, ready-to-send prompt inside <rewritten_prompt>...</rewritten_prompt>, with no meta-commentary inside or outside the tags.",
    ...ANALYSIS_OUTPUT_FORMAT,
  ].join("\n")
}

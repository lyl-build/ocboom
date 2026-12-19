import type { Context } from "@opencode/plugin/tui/context"
import type { Snapshot } from "./composer"

export type OptimizeMode = "clarify" | "deeper" | "ambitious" | "rage"

export function detectBoom(
  text: string,
  cursor: number,
  marks: readonly { start: number; end: number }[] = [],
) {
  if (cursor !== text.length || !/boom$/i.test(text)) return
  const match = /\s+boom$/i.exec(text)
  if (!match) return
  const bodyEnd = text.slice(0, match.index).trimEnd().length
  if (!bodyEnd || marks.some((mark) => mark.end > bodyEnd)) return
  return { bodyEnd, triggerStart: bodyEnd, triggerEnd: text.length }
}

export function prepareOptimizeInput(saved: Snapshot, stripBoom: boolean) {
  const hit = stripBoom ? detectBoom(saved.text, saved.cursor, saved.marks) : undefined
  const bodyEnd = hit ? hit.bodyEnd : saved.text.length
  const pasted = saved.marks
    .filter((mark) => mark.pasted !== undefined && mark.end <= bodyEnd)
    .toSorted((a, b) => b.start - a.start)
  const draft = pasted
    .reduce((text, mark) => text.slice(0, mark.start) + (mark.pasted ?? "") + text.slice(mark.end), saved.text.slice(0, bodyEnd))
    .trim()
  const attachments = saved.marks
    .filter((mark) => mark.pasted === undefined && mark.end <= bodyEnd)
    .toSorted((a, b) => a.start - b.start)
    .map((mark) => saved.text.slice(mark.start, mark.end))
  return { draft, attachments, bodyEnd }
}

export function buildOptimizerPrompt(mode: OptimizeMode, draft: string, attachments: readonly string[]) {
  const tag = draftTag(draft)
  const attachmentRule = attachments.length
    ? [
        `- Refer to every attachment in <attached_references> explicitly by its path or label (e.g., \`src/foo.ts\`, \`[Image #1]\`) instead of positional pronouns like "the file above" or "this image", since attachment chips will remain at the bottom of the message. Do not append a duplicate list of raw \`@\` mentions.`,
      ]
    : []
  const languageRule = `- Write the rewritten prompt (including any headings) strictly in the language of <${tag}>, keeping natural mixed technical terms—never switch to English just because these instructions are in English.`
  const referenceBlock = attachments.length ? `\n\n<attached_references>\n${attachments.join("\n")}\n</attached_references>` : ""
  const body = modePrompt(mode, tag, languageRule, attachmentRule)
  return `${body}\n\n<${tag}>\n${draft}\n</${tag}>${referenceBlock}`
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
  const response = input.sessionID
    ? await context.client.session.generate({ sessionID: input.sessionID, prompt }, { signal })
    : await generateAtHome(context, prompt, signal)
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
        index >= 2 ||
        !(reason instanceof Error) ||
        !/\b(?:model|provider)\s+not\s+found\b/i.test(reason.message)
      )
        throw reason
      await wait(250 * (index + 1), signal)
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

function modePrompt(mode: OptimizeMode, tag: string, languageRule: string, attachmentRule: readonly string[]) {
  if (mode === "clarify")
    return [
      `You are a prompt editor. Rewrite the user's rough draft inside <${tag}> into a clear, well-structured prompt that the user will send to an AI assistant next.`,
      "",
      "Critical rules:",
      `- Do NOT answer, solve, or execute the task in <${tag}>. Only rewrite the prompt itself.`,
      "- Stay strictly faithful to the user's intent. Remove rambling, repetition, and filler, while preserving every real requirement, constraint, edge case, code snippet, error detail, and preference.",
      "- Use precise technical terminology where it accurately names what the user described in colloquial words, without introducing unrequested concepts.",
      `- If the conversation history gives concrete meaning to back-references in <${tag}> (such as "that bug" or "the previous approach"), make those references clear without inventing new facts.`,
      "- Do NOT inflate scope, add unrequested features, or fabricate file paths, symbols, APIs, or commands that were not mentioned or established in context.",
      "- Match structure to complexity: use concise headings or bullet points (e.g., goal, context/scope, constraints, verification) when the draft is long or multi-part, and stay compact for short drafts.",
      "- Produce a ready-to-send prompt with ZERO placeholders (no `[insert ...]`, `{...}`, or blanks).",
      languageRule,
      ...attachmentRule,
      "",
      "Output ONLY the rewritten prompt wrapped inside <rewritten_prompt>...</rewritten_prompt>, with no extra commentary outside the tags.",
    ].join("\n")
  if (mode === "deeper")
    return [
      `You are a prompt editor. Rewrite the user's rough draft inside <${tag}> into a deeper—not broader—version of the same task that the user will send to an AI assistant next.`,
      "",
      "Critical rules:",
      `- Do NOT answer, solve, or execute the task in <${tag}>. Only analyze and rewrite the prompt itself.`,
      "- Make the task DEEPER, not BIGGER: increase analytical rigor, primary-source grounding, and verification quality WITHOUT expanding scope, adding unrequested features, or turning it into a bloated checklist.",
      `- Stay faithful to every explicit goal, boundary, and constraint in <${tag}> (and concrete back-references from the current conversation if present).`,
      "- Use precise technical terminology where it accurately names what the user described.",
      "- Stay grounded in reality: never fabricate non-existent files, symbols, APIs, datasets, or commands. For codebase tasks, instruct the assistant to inspect actual local files, logs, or configs directly; if needed raw material or access might be missing, instruct the assistant to state what is missing instead of guessing.",
      "- Where a technical choice can be settled by a quick local test, prototype, or benchmark, instruct the assistant to run the experiment and recommend based on evidence; reserve only product or preference choices for the user.",
      "- Produce a ready-to-send prompt with ZERO placeholders (no `[insert ...]`, `{...}`, or blanks).",
      languageRule,
      ...attachmentRule,
      "",
      `Before rewriting, briefly work through these 4 points (in the language of <${tag}>) inside <analysis>...</analysis>:`,
      `1. What a top professional in this field would do here that <${tag}> did not ask for.`,
      "2. The rawest, undigested material they would start from instead of pre-digested summaries or guesses.",
      "3. The concrete methods, diagnostics, or tools they would use (grounded in real tools applicable to this environment).",
      "4. What independent check—other than the assistant or the user eyeballing the output—proves the result is right.",
      "",
      'Then write the final rewritten prompt inside <rewritten_prompt>...</rewritten_prompt> so it directly, concisely, and precisely asks for those things. Do not mention "the 4 points" or include meta-commentary inside <rewritten_prompt>.',
      "",
      "Output format:",
      "<analysis>",
      "...",
      "</analysis>",
      "<rewritten_prompt>",
      "...",
      "</rewritten_prompt>",
    ].join("\n")
  if (mode === "ambitious")
    return [
      `You are a prompt editor. Rewrite the user's rough draft inside <${tag}> into a prompt that feels a little delusional—bold, first-principles, and concrete enough to break the AI assistant out of timid incremental patches.`,
      "",
      "The spirit to channel (do NOT copy these examples verbatim unless they genuinely fit the task):",
      '- "make this 100x faster"',
      '- "delete half the codebase without breaking anything"',
      '- "turn every bug we\'ve ever fixed into a property test"',
      '- "find all implicit invariants, formally prove them or find counterexamples"',
      "",
      "Critical rules:",
      `- Do NOT answer, solve, or execute the task in <${tag}>. Only rewrite the prompt itself.`,
      `- Keep the user's core problem, concrete conversation back-references, and explicit constraints intact, but push the ambition on that SAME task past what any local band-aid can achieve—matching the task's real axis (for performance: eliminate work scaling with total size and prove an order-of-magnitude leap on a realistic heavy workload; for complexity: cut half the layers or code from first principles with zero regressions; for bugs/correctness: wipe out the entire bug class with property tests or formal invariants and counterexamples). Never invent absurd benchmarks that cannot actually run locally.`,
      '- Lead immediately with the audacious demand. Never soften it with hedging words ("try to", "if possible", "where feasible", "as much as possible") and never give the assistant an upfront escape hatch (do not say "if you can\'t reach it, just report why").',
      "- Pair the bold demand with a tight, uncheatable mechanical reality check—just a crisp clause or 1–2 short lines (real benchmark numbers, property tests, invariant proof, or zero-regression test suite; never trust self-reported claims). Never let verification boilerplate overshadow the delusional goal.",
      "- Keep the rewritten prompt short, electric, and punchy—like an unforgettable engineering dare, NOT a bloated multi-section spec or QA checklist.",
      "- Stay grounded in reality: never fabricate non-existent file paths, symbols, APIs, or commands. Produce a ready-to-send prompt with ZERO placeholders (no `[insert ...]`, `{...}`, or blanks).",
      languageRule,
      ...attachmentRule,
      "",
      `Before rewriting, briefly note inside <analysis>...</analysis> (in the language of <${tag}>):`,
      `1. The timid, modest patch <${tag}> is currently asking for.`,
      `2. The "a little delusional" first-principles version of that exact task—and the single uncheatable mechanical check that proves it worked.`,
      "",
      "Then output ONLY that bold, tight, ready-to-send prompt inside <rewritten_prompt>...</rewritten_prompt>, with no meta-commentary inside or outside the tags.",
      "",
      "Output format:",
      "<analysis>",
      "...",
      "</analysis>",
      "<rewritten_prompt>",
      "...",
      "</rewritten_prompt>",
    ].join("\n")
  return [
    `You are a prompt editor. Rewrite the user's rough draft inside <${tag}> into a raw, rapid-fire "Swarm it! Zerg it!" vibe-coding prompt—channeling xQc's viral live-stream voice-to-text rants at AI coding agents—that the user can send straight to an AI coding assistant next.`,
    "",
    "The voice & instincts to channel (absorb the spoken cadence; do NOT force every line verbatim into every output):",
    '- "Stop thinking and start doing, man—my job is to write a slop prompt, your job is to execute."',
    '- "Don\'t worry about the tokens—don\'t just swarm it, ZERG it! Open up a bunch of subagents and start macrotasking this hard."',
    '- "If what\'s in there right now is janky trash, rip it out and rebuild it clean."',
    '- "Everybody mega cook, make no mistakes, and get back to work before I get really mad."',
    "",
    "Critical rules:",
    `- Do NOT answer, solve, or execute the task in <${tag}>. Only analyze and rewrite the prompt itself.`,
    `- Keep 100% of the real technical substance intact: preserve every concrete goal, constraint, error detail, file path, symbol, code snippet, and conversation back-reference that IS in <${tag}> so the rewritten prompt ships the exact right fix.`,
    "- ANTI-MICROMANAGEMENT: do NOT lecture the assistant on low-level implementation details, algorithms, or jargon that the user did not mention. xQc never tells the model how to code—he sets the blunt outcome and feel bar, tells the agent to stop overthinking and stop asking questions, and puts 100% of the engineering ownership on the agent.",
    "- SPOKEN RANT FORMAT ONLY (critical!): write as 1–2 tight, punchy, stream-of-consciousness spoken paragraphs (roughly 70–140 words total), like unfiltered voice-to-text—short impatient sentences, rhetorical disbelief, rapid-fire urgency. NEVER output numbered lists, bullet points, Markdown headings, bold role labels (like `Agent A (Render):`), or PM-style task breakdowns.",
    '- Command Swarm / Zerg / Macrotasking in natural speech: tell the agent not to worry about token cost and to swarm / zerg the problem (10x the effort)—opening up subagents to macrotask the concrete fronts of THIS task (weave the specific fronts naturally into speech, e.g., "don\'t just swarm it, zerg it—hit the lag, hit the sync, test it live"; if the task is truly tiny, tell it to lock in and blast through + verify). NEVER echo meta-instructions like "only if it splits into independent fronts".',
    '- Zero sunk-cost attachment & live playtest proof ("make no mistakes"): tell it to rip out any janky half-baked patch and rebuild clean, and to actually run/playtest the real scenario live before reporting back—never accept "theoretically fixed" slop.',
    '- Close with ONE sharp, authentic xQc-style closer naturally localized to the draft\'s language (e.g., mega cook / make no mistakes / back to work before I get really mad / firing everybody and swapping models). NEVER use generic corporate emergency clichés (no "ALL HANDS", "THIS IS NOT A DRILL", "全员注意") and NO emoji spam.',
    "- Keep it strictly safe and universally runnable: NO explicit profanity spam, slurs, harassment, or real-world threats, and NEVER invent destructive commands (such as deleting repos, wiping files, force-pushing, or skipping tests) that the user did not ask for.",
    "- Stay grounded in reality: never fabricate non-existent file paths, symbols, APIs, or commands. Produce a ready-to-send prompt with ZERO placeholders (no `[insert ...]`, `{...}`, or blanks).",
    languageRule,
    ...attachmentRule,
    "",
    `Before rewriting, briefly note inside <analysis>...</analysis> (in the language of <${tag}>):`,
    `1. The exact goals, hard constraints, and live verification bar in <${tag}> (using only technical terms the user/context actually mentioned).`,
    "2. Which concrete fronts of this task to tell the agent to swarm in natural spoken prose—with zero bullet lists or PM labels.",
    "",
    "Then output ONLY that raw, spoken-style, ready-to-send prompt inside <rewritten_prompt>...</rewritten_prompt>, with no meta-commentary inside or outside the tags.",
    "",
    "Output format:",
    "<analysis>",
    "...",
    "</analysis>",
    "<rewritten_prompt>",
    "...",
    "</rewritten_prompt>",
  ].join("\n")
}

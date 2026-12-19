import { expect, test } from "bun:test"
import { extract, extractConversation } from "../src/extract"

test("block structure, nested lists and quotes are visited once", () => {
  expect(
    extract(
      "# A heading. Another clause.\n\n- First **item**.\n  - Nested [label](https://hidden.example).\n\n> A quote. Next sentence!\n\n---\n\n[ref]: https://hidden.example",
    ),
  ).toEqual(["A heading. Another clause.", "First item.", "Nested label.", "A quote.", "Next sentence!"])
})

test("table headers and cells stay separate without display metadata", () => {
  expect(
    extract(
      "| Task | Advice |\n| --- | --- |\n| Save | **Disable** [Save](https://hidden). Test again! |\n| Empty | |",
    ),
  ).toEqual(["Task", "Advice", "Save", "Disable Save.", "Test again!", "Empty"])
})

test("inline structure decodes entities once, keeps escapes, code and HTML literal", () => {
  expect(
    extract(
      "**Bold** *italic* ~~gone~~ [label](https://hidden) ![alt](image.png) ![](empty.png) \\*escaped\\* &amp; &amp;amp; `&amp; a. B` <br> end.",
    ),
  ).toEqual(["Bold italic gone label alt *escaped* & &amp; &amp; a. B <br> end."])
  expect(extract("<div>Raw &amp;\n  body</div>\n")).toEqual(["<div>Raw &amp;\n  body</div>\n"])
  expect(extract("```ts\n  const x = '&amp;';\n\tuse(x)\n```")).toEqual(["  const x = '&amp;';\n\tuse(x)"])
})

test("hard Markdown breaks split, soft whitespace folds, HTML br remains literal", () => {
  expect(extract("![An **important** &amp; \\*literal\\* image](image.png)")).toEqual([
    "An important & *literal* image",
  ])
  expect(extract("soft\n  line  \nnext\\\nlast<br>same")).toEqual(["soft line", "next", "last<br>same"])
})

test("sentences preserve abbreviations, URLs, numbers, inline code and closing quotes", () => {
  expect(
    extract(
      "Dr. Smith met J. Doe. Try e.g. this case. Use `a. B` at https://example.com/a.b and 3.14. “Done!” Next.\n\n你好世界。继续测试！",
    ),
  ).toEqual([
    "Dr. Smith met J. Doe.",
    "Try e.g. this case.",
    "Use a. B at https://example.com/a.b and 3.14.",
    "“Done!”",
    "Next.",
    "你好世界。",
    "继续测试！",
  ])
})

test("extractConversation surfaces atomic inline code, table cells, and meaningful code lines without duplicating exact text", () => {
  const md = [
    "Check `src/payments/charge.ts:88` and `x` plus `createChargeWithRetry()` twice: `src/payments/charge.ts:88`.",
    "",
    "| Location | Notes |",
    "| --- | --- |",
    "| `src/api/checkout.ts:41` | Duplicate POST |",
    "",
    "```ts",
    "export async function createChargeWithRetry(id: string) {",
    "  const res = await gateway.charge({ id })",
    "  return res",
    "}",
    "```",
  ].join("\n")
  const fragments = extractConversation(md)
  const tierOf = (text: string) => fragments.find((item) => item.text === text)?.tier
  expect(tierOf("src/payments/charge.ts:88")).toBe(0)
  expect(tierOf("createChargeWithRetry()")).toBe(0)
  // Trivial 1-char inline code is not promoted as an atomic candidate.
  expect(tierOf("x")).toBeUndefined()
  // Table cell whose full text equals an inline codespan keeps the highest priority (tier 0) once.
  expect(fragments.filter((item) => item.text === "src/api/checkout.ts:41")).toEqual([
    { text: "src/api/checkout.ts:41", tier: 0 },
  ])
  expect(tierOf("Duplicate POST")).toBe(1)
  // Multi-line code blocks emit trimmed meaningful lines (skipping lone braces) plus the full block.
  expect(tierOf("const res = await gateway.charge({ id })")).toBe(1)
  expect(tierOf("}")).toBeUndefined()
  expect(fragments.some((item) => item.tier === 2 && item.text.includes("return res\n}"))).toBe(true)
  // Plain extract() stays pure (no duplicated inline atoms) so saved prompt summaries stay clean.
  expect(extract("Check `src/a.ts` now.")).toEqual(["Check src/a.ts now."])
})

import { describe, it, expect } from "vitest";
import { markdownToSpeechText, splitSpeechChunks } from "../src/lib/speech";

describe("Speech & Audio Summary Utilities", () => {
  it("strips Markdown formatting for natural TTS narration", () => {
    const md = [
      "# Main Heading",
      "",
      "Here is **bold** and *italic* text with `inlineCode` and a [link](https://example.com).",
      "",
      "- Bullet one",
      "1. Numbered two",
      "> Quoted insight",
    ].join("\n");

    const spoken = markdownToSpeechText(md);
    expect(spoken).toBe(
      "Main Heading Here is bold and italic text with inlineCode and a link. Bullet one Numbered two Quoted insight",
    );
  });

  it("splits long text into bounded sentence-aware chunks", () => {
    const text =
      "First sentence is short. Second sentence is also concise. Third sentence adds more detail so we exceed the limit cleanly. Fourth sentence wraps up.";
    const chunks = splitSpeechChunks(text, 70);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(70);
    }
    expect(chunks.join(" ")).toBe(text);
  });
});

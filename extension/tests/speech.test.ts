import { describe, it, expect, afterEach, vi } from "vitest";
import {
  markdownToSpeechText,
  scoreVoice,
  SpeechPlayer,
  splitSpeechChunks,
  splitSpeechChunksWithPauses,
} from "../src/lib/speech";

describe("Speech & Audio Summary Utilities", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("adds natural sentence-ending punctuation for headings, bullets, and quotes", () => {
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
      "Main Heading.\n\nHere is bold and italic text with inlineCode and a link.\n\nBullet one. Numbered two. Quoted insight.",
    );
  });

  it("strips table pipes, separator dashes, horizontal rules, and emojis", () => {
    const md = [
      "---",
      "",
      "| Feature | Status |",
      "| --- | :---: |",
      "| Audio | Ready 🚀 |",
      "",
      "Input -> Output",
    ].join("\n");

    const spoken = markdownToSpeechText(md);
    expect(spoken).not.toContain("|");
    expect(spoken).not.toContain("---");
    expect(spoken).not.toContain("🚀");
    expect(spoken).toContain("Feature, Status.");
    expect(spoken).toContain("Audio, Ready.");
    expect(spoken).toContain("Input to Output");
  });

  it("splits long text into bounded sentence-aware chunks with longer paragraph pauses", () => {
    const text =
      "Heading line.\n\nFirst sentence is short. Second sentence adds more detail so we exceed the limit cleanly. Third sentence wraps up.";
    const chunks = splitSpeechChunksWithPauses(text, 70);

    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0].text).toBe("Heading line.");
    expect(chunks[0].pauseAfterMs).toBe(450);

    const plain = splitSpeechChunks(text, 70);
    for (const chunk of plain) {
      expect(chunk.length).toBeLessThanOrEqual(70);
    }
  });

  it("ranks natural/neural and Google voices ahead of legacy robotic desktop voices", () => {
    const legacy = scoreVoice({
      name: "Microsoft David Desktop - English (United States)",
      lang: "en-US",
      localService: true,
    });
    const google = scoreVoice({
      name: "Google US English",
      lang: "en-US",
      localService: false,
    });
    const natural = scoreVoice({
      name: "Microsoft Aria Online (Natural) - English (United States)",
      lang: "en-US",
      localService: false,
    });

    expect(natural).toBeGreaterThan(google);
    expect(google).toBeGreaterThan(legacy);
  });

  it("does not emit intermediate idle state on play() and supports pause/resume/skip", () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        text: string;
        rate = 1;
        pitch = 1;
        onend: (() => void) | null = null;
        onerror: ((e: { error: string }) => void) | null = null;
        constructor(text: string) {
          this.text = text;
        }
      },
    );
    Object.defineProperty(window, "speechSynthesis", {
      value: { speak, cancel, getVoices: () => [] },
      configurable: true,
    });

    const states: string[] = [];
    const player = new SpeechPlayer({
      onStateChange: (s) => states.push(s),
    });

    const started = player.play("Sentence one. Sentence two. Sentence three.");
    expect(started).toBe(true);
    expect(states).toEqual(["playing"]);

    player.pause();
    expect(states).toEqual(["playing", "paused"]);
    expect(player.getState()).toBe("paused");

    player.resume();
    expect(states).toEqual(["playing", "paused", "playing"]);

    player.stop();
    expect(states).toEqual(["playing", "paused", "playing", "idle"]);
  });
});

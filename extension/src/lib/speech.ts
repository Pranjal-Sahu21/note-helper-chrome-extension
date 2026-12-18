export type SpeechState = "idle" | "playing" | "paused";

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

/**
 * Converts Markdown into clean spoken prose by stripping syntax tokens
 * while preserving readable text (headings, list items, links).
 */
export function markdownToSpeechText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/(\*\*|__|\*|_|~~)/g, "")
    .replace(/^[-*_]{3,}\s*$/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits long text into sentence-aware chunks to avoid Chrome's
 * speechSynthesis timeout/cutoff on long utterances.
 */
export function splitSpeechChunks(text: string, maxLen = 180): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (!sentence) continue;
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = "";
      }
      // Hard-split very long sentences at word boundaries
      const words = sentence.split(/\s+/);
      let part = "";
      for (const word of words) {
        if ((part + " " + word).trim().length > maxLen) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) chunks.push(part.trim());
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxLen) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

export interface SpeechPlayerCallbacks {
  onStateChange?: (state: SpeechState) => void;
  onError?: (message: string) => void;
}

export class SpeechPlayer {
  private chunks: string[] = [];
  private chunkIndex = 0;
  private rate = 1;
  private state: SpeechState = "idle";
  private runToken = 0;
  private callbacks: SpeechPlayerCallbacks = {};

  constructor(callbacks?: SpeechPlayerCallbacks) {
    if (callbacks) {
      this.callbacks = callbacks;
    }
  }

  setCallbacks(callbacks: SpeechPlayerCallbacks): void {
    this.callbacks = callbacks;
  }

  getState(): SpeechState {
    return this.state;
  }

  getRate(): number {
    return this.rate;
  }

  setRate(rate: number): void {
    this.rate = rate;
    if (this.state === "playing" && isSpeechSynthesisSupported()) {
      // Restart current chunk at the new playback rate
      const resumeIndex = this.chunkIndex;
      this.runToken += 1;
      window.speechSynthesis.cancel();
      this.chunkIndex = resumeIndex;
      this.speakNextChunk(this.runToken);
    }
  }

  play(markdownOrText: string, rate?: number): boolean {
    if (!isSpeechSynthesisSupported()) {
      this.callbacks.onError?.("Text-to-speech is not supported in this browser.");
      return false;
    }

    const spoken = markdownToSpeechText(markdownOrText);
    const chunks = splitSpeechChunks(spoken);
    if (chunks.length === 0) {
      this.callbacks.onError?.("No readable text available to play.");
      return false;
    }

    this.stop();
    if (rate !== undefined) {
      this.rate = rate;
    }
    this.chunks = chunks;
    this.chunkIndex = 0;
    this.setState("playing");
    this.speakNextChunk(this.runToken);
    return true;
  }

  pause(): void {
    if (this.state !== "playing" || !isSpeechSynthesisSupported()) return;
    window.speechSynthesis.pause();
    this.setState("paused");
  }

  resume(): void {
    if (this.state !== "paused" || !isSpeechSynthesisSupported()) return;
    window.speechSynthesis.resume();
    this.setState("playing");
  }

  stop(): void {
    this.runToken += 1;
    this.chunks = [];
    this.chunkIndex = 0;
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
    this.setState("idle");
  }

  private setState(next: SpeechState): void {
    this.state = next;
    this.callbacks.onStateChange?.(next);
  }

  private speakNextChunk(token: number): void {
    if (token !== this.runToken) return;

    if (this.chunkIndex >= this.chunks.length) {
      this.setState("idle");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(this.chunks[this.chunkIndex]);
    utterance.rate = this.rate;

    utterance.onend = () => {
      if (token !== this.runToken) return;
      this.chunkIndex += 1;
      this.speakNextChunk(token);
    };

    utterance.onerror = (event) => {
      if (token !== this.runToken) return;
      // Ignore intentional cancellation errors
      if (event.error === "canceled" || event.error === "interrupted") {
        return;
      }
      this.stop();
      this.callbacks.onError?.(`Audio playback error: ${event.error || "unknown"}`);
    };

    window.speechSynthesis.speak(utterance);
  }
}

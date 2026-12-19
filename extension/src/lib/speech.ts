export type SpeechState = "idle" | "playing" | "paused";

export interface SpeechChunk {
  text: string;
  pauseAfterMs: number;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

/**
 * Ensures a line ends with sentence-ending punctuation so TTS voices
 * apply natural falling intonation and a brief pause.
 */
function ensureTerminalPunctuation(line: string): string {
  const trimmed = line.trim();
  if (!trimmed) return "";
  if (/[.!?…:;]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

/**
 * Converts Markdown into natural spoken prose with proper sentence endings
 * and preserved paragraph breaks (represented as double newlines).
 */
export function markdownToSpeechText(markdown: string): string {
  const normalized = markdown
    .replace(/\r\n/g, "\n")
    .replace(/```[\s\S]*?```/g, "\n")
    .replace(/<br\s*\/?>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|__|\*|_|~~)/g, "");

  const blocks = normalized
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block
        .split("\n")
        .map((raw) => {
          let line = raw.trim();
          if (!line) return "";
          if (/^[-*_~=+|:\s]{3,}$/.test(line)) return "";
          if (/^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(line)) return "";

          const isHeading = /^#{1,6}\s+/.test(line);
          const isListItem = /^\s*(?:[-*+•▪▸►]|\d+[.)])\s+/.test(line);
          const isQuote = /^>\s+/.test(line);
          const isTableRow = line.includes("|");

          line = line
            .replace(/^#{1,6}\s+/, "")
            .replace(/^\s*(?:[-*+•▪▸►]|\d+[.)])\s+/, "")
            .replace(/^>\s+/, "");

          if (isTableRow) {
            line = line
              .replace(/^\|+|\|+$/g, "")
              .split("|")
              .map((cell) => cell.trim())
              .filter(Boolean)
              .join(", ");
          }

          line = line
            .replace(/--+|\u2014|\u2013/g, ", ")
            .replace(/=>|->|→|⇒/g, " to ")
            .replace(/\|/g, ", ")
            .replace(/[~^*_`#\\]/g, "")
            .replace(/\p{Extended_Pictographic}/gu, " ")
            .replace(/[•·▪▸►✓✔✖✕❌⚠ℹ]/g, " ")
            .replace(/\s*,\s*,+/g, ", ")
            .replace(/\s+([.,!?;:])/g, "$1")
            .replace(/([.,!?;:])\s*\./g, "$1")
            .replace(/\s+/g, " ")
            .trim();

          if (!line || !/[a-zA-Z0-9]/.test(line)) return "";
          if (isHeading || isListItem || isQuote || isTableRow) {
            return ensureTerminalPunctuation(line);
          }
          return line;
        })
        .filter(Boolean);

      return lines
        .join(" ")
        .replace(/\s*,\s*\./g, ".")
        .replace(/\.{2,}/g, ".")
        .replace(/\s+/g, " ")
        .trim();
    })
    .filter(Boolean);

  return blocks.join("\n\n").trim();
}

/**
 * Splits text into sentence-aware chunks with natural pause durations
 * (longer after headings/paragraphs, shorter between sentences).
 */
export function splitSpeechChunksWithPauses(
  text: string,
  maxLen = 200,
): SpeechChunk[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const chunks: SpeechChunk[] = [];

  for (const para of paragraphs) {
    const sentences = para.split(/(?<=[.!?])\s+/).filter(Boolean);
    let current = "";
    const paraChunks: string[] = [];

    for (const sentence of sentences) {
      if (sentence.length > maxLen) {
        if (current) {
          paraChunks.push(current.trim());
          current = "";
        }
        // Split very long sentences at commas/semicolons first, then word boundaries
        const clauses = sentence.split(/(?<=[,;:])\s+/);
        let part = "";
        for (const clause of clauses) {
          if (clause.length > maxLen) {
            if (part) {
              paraChunks.push(part.trim());
              part = "";
            }
            const words = clause.split(/\s+/);
            let wordPart = "";
            for (const word of words) {
              if ((wordPart + " " + word).trim().length > maxLen) {
                if (wordPart) paraChunks.push(wordPart.trim());
                wordPart = word;
              } else {
                wordPart = wordPart ? `${wordPart} ${word}` : word;
              }
            }
            if (wordPart) paraChunks.push(wordPart.trim());
          } else if ((part + " " + clause).trim().length > maxLen) {
            if (part) paraChunks.push(part.trim());
            part = clause;
          } else {
            part = part ? `${part} ${clause}` : clause;
          }
        }
        if (part) paraChunks.push(part.trim());
        continue;
      }

      const candidate = current ? `${current} ${sentence}` : sentence;
      if (candidate.length > maxLen) {
        if (current) paraChunks.push(current.trim());
        current = sentence;
      } else {
        current = candidate;
      }
    }

    if (current.trim()) {
      paraChunks.push(current.trim());
    }

    paraChunks.forEach((chunkText, idx) => {
      const isLastInPara = idx === paraChunks.length - 1;
      chunks.push({
        text: chunkText,
        pauseAfterMs: isLastInPara ? 450 : 200,
      });
    });
  }

  return chunks;
}

/**
 * Convenience wrapper returning plain chunk strings.
 */
export function splitSpeechChunks(text: string, maxLen = 200): string[] {
  return splitSpeechChunksWithPauses(text, maxLen).map((c) => c.text);
}

/**
 * Scores voices to automatically pick the most natural, human-like voice
 * available in the browser (preferring Microsoft Natural/Neural & Google voices).
 */
export function scoreVoice(voice: Pick<SpeechSynthesisVoice, "name" | "lang" | "localService">): number {
  const name = voice.name.toLowerCase();
  const lang = (voice.lang || "").toLowerCase();
  let score = 0;

  // Prefer English voices by default (or matching browser language)
  const navLang =
    typeof navigator !== "undefined" ? (navigator.language || "en").toLowerCase() : "en";
  if (lang === navLang) {
    score += 30;
  } else if (lang.startsWith("en-us") || lang.startsWith("en-gb")) {
    score += 24;
  } else if (lang.startsWith("en")) {
    score += 18;
  } else {
    score -= 20;
  }

  // Strongly prefer neural / natural / online voices
  if (name.includes("natural") || name.includes("neural")) score += 100;
  if (name.includes("aria") || name.includes("jenny") || name.includes("guy")) score += 30;
  if (name.includes("sonia") || name.includes("libby") || name.includes("ryan")) score += 25;
  if (name.includes("online")) score += 20;
  if (name.includes("google")) score += 60;
  if (name.includes("enhanced") || name.includes("premium") || name.includes("siri")) score += 50;
  if (name.includes("samantha") || name.includes("daniel") || name.includes("serena")) score += 35;

  // Deprioritize older robotic desktop voices when better ones exist
  if (name.includes("david") || name.includes("zira") || name.includes("mark")) score -= 15;
  if (name.includes("espeak")) score -= 40;

  return score;
}

export function getRankedVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported() || typeof window.speechSynthesis.getVoices !== "function") {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  return [...voices].sort((a, b) => scoreVoice(b) - scoreVoice(a));
}

export interface SpeechPlayerCallbacks {
  onStateChange?: (state: SpeechState) => void;
  onProgress?: (currentChunk: number, totalChunks: number) => void;
  onVoicesChange?: (voices: SpeechSynthesisVoice[], selectedVoiceURI: string | null) => void;
  onError?: (message: string) => void;
}

export class SpeechPlayer {
  private chunks: SpeechChunk[] = [];
  private chunkIndex = 0;
  private rate = 1;
  private selectedVoiceURI: string | null = null;
  private state: SpeechState = "idle";
  private runToken = 0;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private callbacks: SpeechPlayerCallbacks = {};

  constructor(callbacks?: SpeechPlayerCallbacks) {
    if (callbacks) {
      this.callbacks = callbacks;
    }
    if (isSpeechSynthesisSupported()) {
      this.refreshVoices();
      if ("onvoiceschanged" in window.speechSynthesis) {
        const prev = window.speechSynthesis.onvoiceschanged;
        window.speechSynthesis.onvoiceschanged = (ev) => {
          if (typeof prev === "function") {
            prev.call(window.speechSynthesis, ev);
          }
          this.refreshVoices();
        };
      }
    }
  }

  private refreshVoices(): void {
    const ranked = getRankedVoices();
    if (ranked.length === 0) return;
    if (
      !this.selectedVoiceURI ||
      !ranked.some((v) => v.voiceURI === this.selectedVoiceURI)
    ) {
      this.selectedVoiceURI = ranked[0].voiceURI;
    }
    this.callbacks.onVoicesChange?.(ranked, this.selectedVoiceURI);
  }

  getVoices(): SpeechSynthesisVoice[] {
    return getRankedVoices();
  }

  getSelectedVoiceURI(): string | null {
    return this.selectedVoiceURI;
  }

  setVoice(voiceURI: string): void {
    this.selectedVoiceURI = voiceURI;
    if (this.state === "playing" && isSpeechSynthesisSupported()) {
      const resumeIndex = this.chunkIndex;
      this.clearPauseTimer();
      this.runToken += 1;
      window.speechSynthesis.cancel();
      this.chunkIndex = resumeIndex;
      this.speakNextChunk(this.runToken);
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

  getProgress(): { current: number; total: number } {
    return {
      current: this.chunkIndex,
      total: this.chunks.length,
    };
  }

  setRate(rate: number): void {
    this.rate = rate;
    if (this.state === "playing" && isSpeechSynthesisSupported()) {
      const resumeIndex = this.chunkIndex;
      this.clearPauseTimer();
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
    const chunks = splitSpeechChunksWithPauses(spoken);
    if (chunks.length === 0) {
      this.callbacks.onError?.("No readable text available to play.");
      return false;
    }

    this.refreshVoices();

    // Cancel any previous playback WITHOUT emitting an intermediate "idle" state
    this.stopInternal(false);
    if (rate !== undefined) {
      this.rate = rate;
    }
    this.chunks = chunks;
    this.chunkIndex = 0;
    this.emitProgress();
    this.setState("playing");
    this.speakNextChunk(this.runToken);
    return true;
  }

  pause(): void {
    if (this.state !== "playing" || !isSpeechSynthesisSupported()) return;
    this.clearPauseTimer();
    this.runToken += 1;
    window.speechSynthesis.cancel();
    this.setState("paused");
  }

  resume(): void {
    if (this.state !== "paused" || !isSpeechSynthesisSupported()) return;
    if (this.chunks.length === 0) {
      this.setState("idle");
      return;
    }
    this.setState("playing");
    this.speakNextChunk(this.runToken);
  }

  seekToChunk(index: number): void {
    if (this.chunks.length === 0) return;
    const clamped = Math.max(0, Math.min(index, this.chunks.length - 1));
    this.chunkIndex = clamped;
    this.emitProgress();

    if (this.state === "playing" && isSpeechSynthesisSupported()) {
      this.clearPauseTimer();
      this.runToken += 1;
      window.speechSynthesis.cancel();
      this.speakNextChunk(this.runToken);
    }
  }

  skipBackward(): void {
    if (this.chunks.length === 0) return;
    this.seekToChunk(this.chunkIndex - 1);
  }

  skipForward(): void {
    if (this.chunks.length === 0) return;
    if (this.chunkIndex >= this.chunks.length - 1) {
      this.stop();
      return;
    }
    this.seekToChunk(this.chunkIndex + 1);
  }

  stop(): void {
    this.stopInternal(true);
  }

  private clearPauseTimer(): void {
    if (this.pauseTimer !== null) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private stopInternal(emitIdle: boolean): void {
    this.clearPauseTimer();
    this.runToken += 1;
    this.chunks = [];
    this.chunkIndex = 0;
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
    if (emitIdle) {
      this.emitProgress();
      this.setState("idle");
    }
  }

  private emitProgress(): void {
    this.callbacks.onProgress?.(this.chunkIndex, this.chunks.length);
  }

  private setState(next: SpeechState): void {
    this.state = next;
    this.callbacks.onStateChange?.(next);
  }

  private speakNextChunk(token: number): void {
    if (token !== this.runToken) return;

    if (this.chunkIndex >= this.chunks.length) {
      this.stopInternal(true);
      return;
    }

    const chunk = this.chunks[this.chunkIndex];
    this.emitProgress();

    const utterance = new SpeechSynthesisUtterance(chunk.text);
    utterance.rate = this.rate;
    utterance.pitch = 1;

    if (this.selectedVoiceURI && typeof window.speechSynthesis.getVoices === "function") {
      const voice = window.speechSynthesis
        .getVoices()
        .find((v) => v.voiceURI === this.selectedVoiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
    }

    utterance.onend = () => {
      if (token !== this.runToken) return;
      this.chunkIndex += 1;
      if (this.chunkIndex >= this.chunks.length) {
        this.stopInternal(true);
        return;
      }
      // Insert a natural human breath pause between sentences / paragraphs
      this.clearPauseTimer();
      this.pauseTimer = setTimeout(() => {
        this.pauseTimer = null;
        this.speakNextChunk(token);
      }, chunk.pauseAfterMs);
    };

    utterance.onerror = (event) => {
      if (token !== this.runToken) return;
      if (event.error === "canceled" || event.error === "interrupted") {
        return;
      }
      this.stop();
      this.callbacks.onError?.(`Audio playback error: ${event.error || "unknown"}`);
    };

    window.speechSynthesis.speak(utterance);
  }
}

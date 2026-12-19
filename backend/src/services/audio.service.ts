import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { CreateAudioDTO } from "../types";
import { prisma } from "../db/prisma";
import { isDatabaseEnabled } from "../db/website.repository";
import { summaryService } from "./summary.service";
import { AppError } from "../utils/app-error";

export const DEFAULT_TTS_VOICE = "en-IN-NeerjaNeural";

const inMemoryAudioSummaries: Array<{
  id: string;
  summaryId: string;
  clientId?: string;
  audioUrl?: string;
  duration: number;
  speechText: string;
  createdAt: number;
}> = [];

function ensureTerminalPunctuation(line: string): string {
  const trimmed = line.trim();
  if (!trimmed) return "";
  if (/[.!?…:;]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

/**
 * Converts Markdown into clean spoken prose with natural terminal punctuation
 * for headings, list items, table rows, and blockquotes — stripping noisy
 * symbols (|, ---, ===, HTML tags, emojis) so neural TTS never reads them aloud.
 */
export function markdownToSpeechText(markdown: string): string {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<br\s*\/?>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|__|\*|_|~~)/g, "")
    .split("\n")
    .map((raw) => {
      let line = raw.trim();
      if (!line) return "";

      // Drop pure horizontal rules & ASCII divider lines (---, ===, ***, ___, ~~~)
      if (/^[-*_~=+|:\s]{3,}$/.test(line)) return "";

      // Drop Markdown table alignment/separator rows (| --- | :---: |)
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
        // Replace arrows / dividers with natural pauses or spaces
        .replace(/--+|\u2014|\u2013/g, ", ")
        .replace(/=>|->|→|⇒/g, " to ")
        .replace(/\|/g, ", ")
        .replace(/[~^*_`#\\]/g, "")
        // Strip common decorative emojis & pictographs
        .replace(/\p{Extended_Pictographic}/gu, " ")
        // Strip bullet / middot glyphs
        .replace(/[•·▪▸►✓✔✖✕❌⚠ℹ]/g, " ")
        // Clean up repeated punctuation
        .replace(/\s*,\s*,+/g, ", ")
        .replace(/\s+([.,!?;:])/g, "$1")
        .replace(/([.,!?;:])\s*\./g, "$1")
        .replace(/\s+/g, " ")
        .trim();

      if (!line || !/[a-zA-Z0-9]/.test(line)) return "";
      return isHeading || isListItem || isQuote || isTableRow
        ? ensureTerminalPunctuation(line)
        : line;
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s*,\s*\./g, ".")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

export function estimateSpeechDurationSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  return Math.max(1, Math.round(words / 2.5));
}

export class AudioService {
  /**
   * Synthesizes natural neural speech MP3 bytes using Microsoft Edge Neural TTS
   * (free, no API key required).
   */
  async synthesizeMp3(markdownOrText: string): Promise<Buffer> {
    const speechText = markdownToSpeechText(markdownOrText);
    if (!speechText) {
      throw new AppError(400, "Bad Request", "No readable text provided for audio synthesis");
    }

    const tts = new MsEdgeTTS({
      connectionTimeoutMs: 10000,
      synthesisTimeoutMs: 45000,
    });

    try {
      await tts.setMetadata(
        DEFAULT_TTS_VOICE,
        OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
      );
      const { audioStream } = tts.toStream(speechText);

      const chunks: Buffer[] = [];
      await new Promise<void>((resolve, reject) => {
        audioStream.on("data", (chunk: Buffer | Uint8Array) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        audioStream.on("end", () => resolve());
        audioStream.on("error", (err: Error) => reject(err));
      });

      const audioBuffer = Buffer.concat(chunks);
      if (audioBuffer.length === 0) {
        throw new AppError(502, "Bad Gateway", "TTS provider returned empty audio");
      }
      return audioBuffer;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        502,
        "Bad Gateway",
        "Failed to synthesize audio summary. Please try again.",
      );
    } finally {
      try {
        tts.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  async generateAudio(data: CreateAudioDTO, clientId?: string) {
    const summary = await summaryService.getById(data.summaryId, clientId);
    if (!summary) {
      return null;
    }

    const speechText = markdownToSpeechText(summary.content);
    const duration =
      data.duration ?? estimateSpeechDurationSeconds(speechText);

    if (isDatabaseEnabled()) {
      const created = await prisma.audioSummary.create({
        data: {
          summaryId: summary.id,
          audioUrl: data.audioUrl ?? null,
          duration,
        },
      });
      return {
        id: created.id,
        summaryId: created.summaryId,
        audioUrl: created.audioUrl ?? undefined,
        duration: created.duration ?? duration,
        speechText,
        createdAt: created.createdAt.getTime(),
      };
    }

    const record = {
      id: `backend_aud_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      summaryId: summary.id,
      clientId,
      audioUrl: data.audioUrl,
      duration,
      speechText,
      createdAt: Date.now(),
    };
    inMemoryAudioSummaries.push(record);
    return {
      id: record.id,
      summaryId: record.summaryId,
      audioUrl: record.audioUrl,
      duration: record.duration,
      speechText: record.speechText,
      createdAt: record.createdAt,
    };
  }

  async getById(id: string, clientId?: string) {
    if (isDatabaseEnabled()) {
      const record = await prisma.audioSummary.findFirst({
        where: {
          id,
          ...(clientId ? { summary: { clientId } } : {}),
        },
        include: { summary: true },
      });
      if (!record) return null;

      return {
        id: record.id,
        summaryId: record.summaryId,
        audioUrl: record.audioUrl ?? undefined,
        duration: record.duration ?? undefined,
        speechText: markdownToSpeechText(record.summary.content),
        createdAt: record.createdAt.getTime(),
      };
    }

    const found = inMemoryAudioSummaries.find(
      (item) => item.id === id && (!clientId || item.clientId === clientId),
    );
    if (!found) return null;

    return {
      id: found.id,
      summaryId: found.summaryId,
      audioUrl: found.audioUrl,
      duration: found.duration,
      speechText: found.speechText,
      createdAt: found.createdAt,
    };
  }
}

export const audioService = new AudioService();

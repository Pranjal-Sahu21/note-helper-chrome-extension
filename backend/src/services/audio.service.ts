import { CreateAudioDTO } from "../types";
import { prisma } from "../db/prisma";
import { isDatabaseEnabled } from "../db/website.repository";
import { summaryService } from "./summary.service";

const inMemoryAudioSummaries: Array<{
  id: string;
  summaryId: string;
  clientId?: string;
  audioUrl?: string;
  duration: number;
  speechText: string;
  createdAt: number;
}> = [];

/**
 * Strips Markdown syntax so TTS engines read clean natural prose.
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

export function estimateSpeechDurationSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  // Average ~150 words per minute (2.5 words/sec)
  return Math.max(1, Math.round(words / 2.5));
}

export class AudioService {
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

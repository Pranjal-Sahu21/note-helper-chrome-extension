import { prisma } from "../db/prisma";
import { isDatabaseEnabled, upsertWebsite } from "../db/website.repository";
import { SyncPayloadDTO } from "../validators/sync.validator";

const GENERAL_NOTES_URL = "https://pagegist.local/general-notes";

export interface SyncResult {
  synced: { annotations: number; notes: number; summaries: number };
  skipped: { annotations: number; notes: number; summaries: number };
}

export class SyncService {
  async syncAll(payload: SyncPayloadDTO, clientId?: string): Promise<SyncResult> {
    const result: SyncResult = {
      synced: { annotations: 0, notes: 0, summaries: 0 },
      skipped: { annotations: 0, notes: 0, summaries: 0 },
    };

    if (!isDatabaseEnabled()) {
      return result;
    }

    for (const ann of payload.annotations) {
      const website = await upsertWebsite(ann.url, ann.pageTitle);
      const existing = await prisma.annotation.findFirst({
        where: {
          websiteId: website.id,
          selectedText: ann.selectedText,
          ...(clientId ? { clientId } : {}),
        },
        select: { id: true },
      });

      if (existing) {
        result.skipped.annotations += 1;
        continue;
      }

      await prisma.annotation.create({
        data: {
          websiteId: website.id,
          clientId: clientId ?? null,
          selectedText: ann.selectedText,
          note: ann.note ?? null,
          color: ann.color,
          anchor: ann.anchor as object,
          ...(ann.createdAt ? { createdAt: new Date(ann.createdAt) } : {}),
        },
      });
      result.synced.annotations += 1;
    }

    for (const note of payload.notes) {
      const targetUrl =
        note.url && /^https?:\/\//i.test(note.url) ? note.url : GENERAL_NOTES_URL;
      const website = await upsertWebsite(
        targetUrl,
        note.pageTitle || (targetUrl === GENERAL_NOTES_URL ? "General Notes" : undefined),
      );
      const existing = await prisma.note.findFirst({
        where: {
          websiteId: website.id,
          content: note.content,
          title: note.title ?? null,
          ...(clientId ? { clientId } : {}),
        },
        select: { id: true },
      });

      if (existing) {
        result.skipped.notes += 1;
        continue;
      }

      await prisma.note.create({
        data: {
          websiteId: website.id,
          clientId: clientId ?? null,
          title: note.title ?? null,
          content: note.content,
          ...(note.createdAt ? { createdAt: new Date(note.createdAt) } : {}),
        },
      });
      result.synced.notes += 1;
    }

    for (const summary of payload.summaries) {
      const website = await upsertWebsite(summary.url, summary.pageTitle);
      const existing = await prisma.summary.findFirst({
        where: {
          websiteId: website.id,
          mode: summary.mode,
          content: summary.content,
          ...(clientId ? { clientId } : {}),
        },
        select: { id: true },
      });

      if (existing) {
        result.skipped.summaries += 1;
        continue;
      }

      await prisma.summary.create({
        data: {
          websiteId: website.id,
          clientId: clientId ?? null,
          mode: summary.mode,
          content: summary.content,
          ...(summary.createdAt ? { createdAt: new Date(summary.createdAt) } : {}),
        },
      });
      result.synced.summaries += 1;
    }

    return result;
  }
}

export const syncService = new SyncService();

import { CreateSummaryDTO } from "../types";
import { summarizeContent, SummaryMode } from "../ai/llm/groq";
import { prisma } from "../db/prisma";
import { isDatabaseEnabled, upsertWebsite } from "../db/website.repository";
import { logger } from "../utils/logger";

const inMemorySummaries: Array<{
  id: string;
  clientId?: string;
  url: string;
  title?: string;
  mode: string;
  content: string;
  createdAt: number;
}> = [];

function mapDbSummary(record: {
  id: string;
  mode: string;
  content: string;
  createdAt: Date;
  website: { url: string; title: string | null };
}) {
  return {
    id: record.id,
    url: record.website.url,
    title: record.website.title ?? undefined,
    mode: record.mode,
    content: record.content,
    createdAt: record.createdAt.getTime(),
  };
}

export class SummaryService {
  async generateSummary(data: CreateSummaryDTO, clientId?: string) {
    const { url, title, textContent, mode = "quick" } = data;

    const summaryMarkdown = await summarizeContent(
      title || "",
      textContent,
      mode as SummaryMode,
    );

    if (isDatabaseEnabled()) {
      try {
        const website = await upsertWebsite(url, title);
        const created = await prisma.summary.create({
          data: {
            websiteId: website.id,
            clientId: clientId ?? null,
            mode,
            content: summaryMarkdown,
          },
          include: { website: true },
        });
        return mapDbSummary(created);
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === "P1001" || code === "P1002") {
          logger.warn(
            { err, url, code },
            "Database unreachable during summary save; falling back to in-memory record",
          );
        } else {
          throw err;
        }
      }
    }

    const record = {
      id: `backend_sum_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      clientId,
      url,
      title,
      mode,
      content: summaryMarkdown,
      createdAt: Date.now(),
    };
    inMemorySummaries.push(record);
    return record;
  }

  async getAll(urlFilter?: string, clientId?: string) {
    if (isDatabaseEnabled()) {
      const records = await prisma.summary.findMany({
        where: {
          ...(clientId ? { clientId } : {}),
          ...(urlFilter ? { website: { url: urlFilter } } : {}),
        },
        include: { website: true },
        orderBy: { createdAt: "desc" },
      });
      return records.map(mapDbSummary);
    }

    return inMemorySummaries.filter((item) => {
      if (clientId && item.clientId !== clientId) return false;
      if (urlFilter && item.url !== urlFilter) return false;
      return true;
    });
  }

  async getById(id: string, clientId?: string) {
    if (isDatabaseEnabled()) {
      const record = await prisma.summary.findFirst({
        where: {
          id,
          ...(clientId ? { clientId } : {}),
        },
        include: { website: true },
      });
      return record ? mapDbSummary(record) : null;
    }

    return (
      inMemorySummaries.find(
        (item) => item.id === id && (!clientId || item.clientId === clientId),
      ) || null
    );
  }
}

export const summaryService = new SummaryService();

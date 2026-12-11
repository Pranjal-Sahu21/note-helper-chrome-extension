import { CreateSummaryDTO } from "../types";
import { summarizeContent, SummaryMode } from "../ai/llm/groq";
import { prisma } from "../db/prisma";
import { isDatabaseEnabled, upsertWebsite } from "../db/website.repository";

const inMemorySummaries: Array<{
  id: string;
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
  async generateSummary(data: CreateSummaryDTO) {
    const { url, title, textContent, mode = "quick" } = data;

    const summaryMarkdown = await summarizeContent(
      title || "",
      textContent,
      mode as SummaryMode,
    );

    if (isDatabaseEnabled()) {
      const website = await upsertWebsite(url, title);
      const created = await prisma.summary.create({
        data: {
          websiteId: website.id,
          mode,
          content: summaryMarkdown,
        },
        include: { website: true },
      });
      return mapDbSummary(created);
    }

    const record = {
      id: `backend_sum_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      url,
      title,
      mode,
      content: summaryMarkdown,
      createdAt: Date.now(),
    };
    inMemorySummaries.push(record);
    return record;
  }

  async getAll(urlFilter?: string) {
    if (isDatabaseEnabled()) {
      const records = await prisma.summary.findMany({
        where: urlFilter ? { website: { url: urlFilter } } : undefined,
        include: { website: true },
        orderBy: { createdAt: "desc" },
      });
      return records.map(mapDbSummary);
    }

    if (urlFilter) {
      return inMemorySummaries.filter((item) => item.url === urlFilter);
    }
    return inMemorySummaries;
  }

  async getById(id: string) {
    if (isDatabaseEnabled()) {
      const record = await prisma.summary.findUnique({
        where: { id },
        include: { website: true },
      });
      return record ? mapDbSummary(record) : null;
    }

    return inMemorySummaries.find((item) => item.id === id) || null;
  }
}

export const summaryService = new SummaryService();

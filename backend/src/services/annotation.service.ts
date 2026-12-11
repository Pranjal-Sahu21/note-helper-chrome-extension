import { CreateAnnotationDTO, UpdateAnnotationDTO } from "../types";
import { prisma } from "../db/prisma";
import {
  isDatabaseEnabled,
  isPrismaNotFoundError,
  upsertWebsite,
} from "../db/website.repository";

// In-memory fallback array when DATABASE_URL is not configured
const inMemoryAnnotations: Array<{
  id: string;
  url: string;
  pageTitle: string;
  selectedText: string;
  note?: string;
  color: string;
  anchor: unknown;
  createdAt: number;
  updatedAt: number;
}> = [];

function mapDbAnnotation(record: {
  id: string;
  selectedText: string;
  note: string | null;
  color: string;
  anchor: unknown;
  createdAt: Date;
  updatedAt: Date;
  website: { url: string; title: string | null };
}) {
  return {
    id: record.id,
    url: record.website.url,
    pageTitle: record.website.title || "",
    selectedText: record.selectedText,
    note: record.note ?? undefined,
    color: record.color,
    anchor: record.anchor,
    createdAt: record.createdAt.getTime(),
    updatedAt: record.updatedAt.getTime(),
  };
}

export class AnnotationService {
  async getAll(urlFilter?: string) {
    if (isDatabaseEnabled()) {
      const records = await prisma.annotation.findMany({
        where: urlFilter ? { website: { url: urlFilter } } : undefined,
        include: { website: true },
        orderBy: { createdAt: "desc" },
      });
      return records.map(mapDbAnnotation);
    }

    if (urlFilter) {
      return inMemoryAnnotations.filter((item) => item.url === urlFilter);
    }
    return inMemoryAnnotations;
  }

  async getById(id: string) {
    if (isDatabaseEnabled()) {
      const record = await prisma.annotation.findUnique({
        where: { id },
        include: { website: true },
      });
      return record ? mapDbAnnotation(record) : null;
    }

    return inMemoryAnnotations.find((item) => item.id === id) || null;
  }

  async create(data: CreateAnnotationDTO) {
    if (isDatabaseEnabled()) {
      const website = await upsertWebsite(data.url, data.pageTitle);
      const created = await prisma.annotation.create({
        data: {
          websiteId: website.id,
          selectedText: data.selectedText,
          note: data.note ?? null,
          color: data.color || "yellow",
          anchor: data.anchor as object,
        },
        include: { website: true },
      });
      return mapDbAnnotation(created);
    }

    const now = Date.now();
    const newRecord = {
      id: `backend_ann_${now}_${Math.random().toString(36).substring(2, 9)}`,
      url: data.url,
      pageTitle: data.pageTitle,
      selectedText: data.selectedText,
      note: data.note,
      color: data.color || "yellow",
      anchor: data.anchor,
      createdAt: now,
      updatedAt: now,
    };
    inMemoryAnnotations.push(newRecord);
    return newRecord;
  }

  async update(id: string, updates: UpdateAnnotationDTO) {
    if (isDatabaseEnabled()) {
      try {
        const updated = await prisma.annotation.update({
          where: { id },
          data: {
            ...(updates.note !== undefined && { note: updates.note }),
            ...(updates.color !== undefined && { color: updates.color }),
          },
          include: { website: true },
        });
        return mapDbAnnotation(updated);
      } catch (err) {
        if (isPrismaNotFoundError(err)) return null;
        throw err;
      }
    }

    const index = inMemoryAnnotations.findIndex((item) => item.id === id);
    if (index === -1) return null;

    inMemoryAnnotations[index] = {
      ...inMemoryAnnotations[index],
      ...updates,
      updatedAt: Date.now(),
    };
    return inMemoryAnnotations[index];
  }

  async delete(id: string) {
    if (isDatabaseEnabled()) {
      try {
        await prisma.annotation.delete({ where: { id } });
        return true;
      } catch (err) {
        if (isPrismaNotFoundError(err)) return false;
        throw err;
      }
    }

    const index = inMemoryAnnotations.findIndex((item) => item.id === id);
    if (index === -1) return false;
    inMemoryAnnotations.splice(index, 1);
    return true;
  }
}

export const annotationService = new AnnotationService();

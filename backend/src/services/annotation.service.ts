import { CreateAnnotationDTO, UpdateAnnotationDTO } from "../types";

// In-memory fallback array when PostgreSQL/Prisma database is not running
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

export class AnnotationService {
  async getAll(urlFilter?: string) {
    if (urlFilter) {
      return inMemoryAnnotations.filter((item) => item.url === urlFilter);
    }
    return inMemoryAnnotations;
  }

  async getById(id: string) {
    return inMemoryAnnotations.find((item) => item.id === id) || null;
  }

  async create(data: CreateAnnotationDTO) {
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
    const index = inMemoryAnnotations.findIndex((item) => item.id === id);
    if (index === -1) return false;
    inMemoryAnnotations.splice(index, 1);
    return true;
  }
}

export const annotationService = new AnnotationService();

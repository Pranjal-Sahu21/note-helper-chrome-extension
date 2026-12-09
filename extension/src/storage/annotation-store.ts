import { Annotation } from "../types/annotation";
import { STORAGE_KEYS } from "../config/constants";
import { chromeStorage } from "./chrome-storage";

export class AnnotationStore {
  private key = STORAGE_KEYS.ANNOTATIONS;

  async getAll(): Promise<Annotation[]> {
    const list = await chromeStorage.get<Annotation[]>(this.key);
    return Array.isArray(list) ? list : [];
  }

  async getByUrl(url: string): Promise<Annotation[]> {
    const all = await this.getAll();
    return all.filter((item) => item.url === url);
  }

  async getById(id: string): Promise<Annotation | null> {
    const all = await this.getAll();
    return all.find((item) => item.id === id) || null;
  }

  async create(
    data: Omit<Annotation, "id" | "createdAt" | "updatedAt">,
  ): Promise<Annotation> {
    const all = await this.getAll();
    const now = Date.now();
    const newAnnotation: Annotation = {
      ...data,
      id: `ann_${now}_${Math.random().toString(36).substring(2, 9)}`,
      createdAt: now,
      updatedAt: now,
    };

    all.push(newAnnotation);
    await chromeStorage.set(this.key, all);
    return newAnnotation;
  }

  async update(
    id: string,
    updates: Partial<Omit<Annotation, "id" | "createdAt">>,
  ): Promise<Annotation | null> {
    const all = await this.getAll();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const updated: Annotation = {
      ...all[index],
      ...updates,
      updatedAt: Date.now(),
    };

    all[index] = updated;
    await chromeStorage.set(this.key, all);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const all = await this.getAll();
    const filtered = all.filter((item) => item.id !== id);
    if (filtered.length === all.length) return false;

    await chromeStorage.set(this.key, filtered);
    return true;
  }

  async clear(): Promise<void> {
    await chromeStorage.remove(this.key);
  }
}

export const annotationStore = new AnnotationStore();

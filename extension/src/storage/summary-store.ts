import { Summary } from "../types/summary";
import { STORAGE_KEYS } from "../config/constants";
import { chromeStorage } from "./chrome-storage";

export class SummaryStore {
  private key = "pagegist_summaries";

  async getAll(): Promise<Summary[]> {
    const list = await chromeStorage.get<Summary[]>(this.key);
    return Array.isArray(list) ? list : [];
  }

  async getByUrl(url: string): Promise<Summary[]> {
    const all = await this.getAll();
    return all.filter((item) => item.url === url);
  }

  async getById(id: string): Promise<Summary | null> {
    const all = await this.getAll();
    return all.find((item) => item.id === id) || null;
  }

  async create(
    data: Omit<Summary, "id" | "createdAt">,
  ): Promise<Summary> {
    const all = await this.getAll();
    const now = Date.now();
    const newSummary: Summary = {
      ...data,
      id: `sum_${now}_${Math.random().toString(36).substring(2, 9)}`,
      createdAt: now,
    };

    all.push(newSummary);
    await chromeStorage.set(this.key, all);
    return newSummary;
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

export const summaryStore = new SummaryStore();

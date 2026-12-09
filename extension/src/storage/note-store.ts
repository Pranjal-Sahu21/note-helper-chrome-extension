import { Note } from "../types/note";
import { STORAGE_KEYS } from "../config/constants";
import { chromeStorage } from "./chrome-storage";

export class NoteStore {
  private key = STORAGE_KEYS.NOTES;

  async getAll(): Promise<Note[]> {
    const list = await chromeStorage.get<Note[]>(this.key);
    return Array.isArray(list) ? list : [];
  }

  async getByUrl(url: string): Promise<Note[]> {
    const all = await this.getAll();
    return all.filter((item) => item.url === url);
  }

  async getById(id: string): Promise<Note | null> {
    const all = await this.getAll();
    return all.find((item) => item.id === id) || null;
  }

  async create(
    data: Omit<Note, "id" | "createdAt" | "updatedAt">,
  ): Promise<Note> {
    const all = await this.getAll();
    const now = Date.now();
    const newNote: Note = {
      ...data,
      id: `note_${now}_${Math.random().toString(36).substring(2, 9)}`,
      createdAt: now,
      updatedAt: now,
    };

    all.push(newNote);
    await chromeStorage.set(this.key, all);
    return newNote;
  }

  async update(
    id: string,
    updates: Partial<Omit<Note, "id" | "createdAt">>,
  ): Promise<Note | null> {
    const all = await this.getAll();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const updated: Note = {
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

export const noteStore = new NoteStore();

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { annotationStore } from "../src/storage/annotation-store";
import { noteStore } from "../src/storage/note-store";
import { chromeStorage, StorageError } from "../src/storage/chrome-storage";

describe("Extension Storage Abstraction Layer", () => {
  beforeEach(async () => {
    await annotationStore.clear();
    await noteStore.clear();
  });

  it("should create and retrieve annotations", async () => {
    const created = await annotationStore.create({
      url: "https://example.com/test",
      pageTitle: "Test Page",
      selectedText: "Sample text highlight",
      color: "yellow",
      anchor: {
        startContainerPath: "p",
        endContainerPath: "p",
        startOffset: 0,
        endOffset: 20,
        exactText: "Sample text highlight",
      },
    });

    expect(created.id).toBeDefined();
    expect(created.selectedText).toBe("Sample text highlight");

    const all = await annotationStore.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe(created.id);

    const byUrl = await annotationStore.getByUrl("https://example.com/test");
    expect(byUrl).toHaveLength(1);
  });

  it("should update and delete annotations", async () => {
    const created = await annotationStore.create({
      url: "https://example.com/test",
      pageTitle: "Test Page",
      selectedText: "To be updated",
      color: "green",
      anchor: {
        startContainerPath: "div",
        endContainerPath: "div",
        startOffset: 0,
        endOffset: 10,
        exactText: "To be updated",
      },
    });

    const updated = await annotationStore.update(created.id, {
      note: "Added contextual note",
    });

    expect(updated?.note).toBe("Added contextual note");

    const deleted = await annotationStore.delete(created.id);
    expect(deleted).toBe(true);

    const remaining = await annotationStore.getAll();
    expect(remaining).toHaveLength(0);
  });

  it("should create, retrieve, update, and delete standalone notes", async () => {
    const created = await noteStore.create({
      title: "My Research Note",
      content: "Important findings from reading",
    });

    expect(created.id).toBeDefined();
    expect(created.title).toBe("My Research Note");

    const all = await noteStore.getAll();
    expect(all).toHaveLength(1);

    const updated = await noteStore.update(created.id, {
      content: "Updated research note content",
    });
    expect(updated?.content).toBe("Updated research note content");

    await noteStore.delete(created.id);
    const afterDelete = await noteStore.getAll();
    expect(afterDelete).toHaveLength(0);
  });

  describe("Chrome Storage Error Handling", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it("rejects set() with StorageError(QUOTA_EXCEEDED) when chrome.runtime.lastError reports quota exceeded", async () => {
      vi.stubGlobal("chrome", {
        runtime: {
          lastError: { message: "QUOTA_BYTES quota exceeded" },
        },
        storage: {
          local: {
            get: (_keys: string[], cb: (res: Record<string, unknown>) => void) => cb({}),
            set: (_items: Record<string, unknown>, cb: () => void) => cb(),
            remove: (_keys: string[], cb: () => void) => cb(),
            clear: (cb: () => void) => cb(),
          },
        },
      });

      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      await expect(chromeStorage.set("test_key", { data: 1 })).rejects.toMatchObject({
        name: "StorageError",
        code: "QUOTA_EXCEEDED",
      });

      // get() should safely return null instead of crashing on runtime.lastError
      const readVal = await chromeStorage.get("test_key");
      expect(readVal).toBeNull();
      expect(consoleSpy).toHaveBeenCalled();
    });

    it("rejects set() with StorageError(CONTEXT_INVALIDATED) when chrome.storage.local throws synchronously", async () => {
      vi.stubGlobal("chrome", {
        runtime: {},
        storage: {
          local: {
            get: () => {
              throw new Error("Extension context invalidated.");
            },
            set: () => {
              throw new Error("Extension context invalidated.");
            },
          },
        },
      });

      vi.spyOn(console, "error").mockImplementation(() => {});

      let caught: unknown;
      try {
        await chromeStorage.set("test_key", { a: 1 });
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(StorageError);
      expect((caught as StorageError).code).toBe("CONTEXT_INVALIDATED");

      const readVal = await chromeStorage.get("test_key");
      expect(readVal).toBeNull();
    });

    it("returns empty array when stored annotation data is corrupted (non-array)", async () => {
      localStorage.setItem("pagegist_annotations", JSON.stringify({ corrupted: true }));
      const all = await annotationStore.getAll();
      expect(all).toEqual([]);
    });

    it("generates and persists a stable anonymous clientId", async () => {
      const { getOrCreateClientId, resetCachedClientIdForTests } = await import(
        "../src/storage/client-id"
      );
      resetCachedClientIdForTests();

      const firstId = await getOrCreateClientId();
      expect(typeof firstId).toBe("string");
      expect(firstId.length).toBeGreaterThanOrEqual(8);

      // Subsequent calls (even after clearing memory cache) return the same persisted ID
      resetCachedClientIdForTests();
      const secondId = await getOrCreateClientId();
      expect(secondId).toBe(firstId);
    });
  });
});

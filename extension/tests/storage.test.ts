import { describe, it, expect, beforeEach } from "vitest";
import { annotationStore } from "../src/storage/annotation-store";
import { noteStore } from "../src/storage/note-store";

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
});

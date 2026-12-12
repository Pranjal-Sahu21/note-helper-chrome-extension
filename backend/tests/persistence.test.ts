import { describe, it, expect, beforeEach, vi } from "vitest";
import { AnnotationService } from "../src/services/annotation.service";
import { SummaryService } from "../src/services/summary.service";
import { prisma } from "../src/db/prisma";
import { env } from "../src/config/env";

vi.mock("../src/db/prisma", () => ({
  prisma: {
    website: {
      upsert: vi.fn(),
    },
    annotation: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
    },
    summary: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock("../src/ai/llm/groq", () => ({
  summarizeContent: vi.fn().mockResolvedValue("# Mock Summary\n\nKey point."),
}));

describe("PostgreSQL / Prisma Persistence", () => {
  const annotationService = new AnnotationService();
  const summaryService = new SummaryService();
  const now = new Date("2026-12-11T02:00:00.000Z");

  beforeEach(() => {
    vi.clearAllMocks();
    (env as { DATABASE_URL?: string }).DATABASE_URL =
      "postgresql://postgres:pass@localhost:5432/pagegist";
  });

  it("persists and queries annotations via Prisma when DATABASE_URL is set", async () => {
    (prisma.website.upsert as any).mockResolvedValue({
      id: "site_1",
      url: "https://react.dev/learn",
      title: "Learn React",
      domain: "react.dev",
    });
    (prisma.annotation.create as any).mockResolvedValue({
      id: "ann_db_1",
      selectedText: "State as a snapshot",
      note: "Important concept",
      color: "yellow",
      anchor: { exactText: "State as a snapshot" },
      createdAt: now,
      updatedAt: now,
      website: { url: "https://react.dev/learn", title: "Learn React" },
    });

    const created = await annotationService.create({
      url: "https://react.dev/learn",
      pageTitle: "Learn React",
      selectedText: "State as a snapshot",
      note: "Important concept",
      color: "yellow",
      anchor: {
        startContainerPath: "p",
        endContainerPath: "p",
        startOffset: 0,
        endOffset: 19,
        exactText: "State as a snapshot",
      },
    });

    expect(prisma.website.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.annotation.create).toHaveBeenCalledTimes(1);
    expect(created.id).toBe("ann_db_1");
    expect(created.url).toBe("https://react.dev/learn");
    expect(created.createdAt).toBe(now.getTime());
  });

  it("returns null/false when Prisma throws P2025 on missing annotation update/delete", async () => {
    (prisma.annotation.update as any).mockRejectedValue({ code: "P2025" });
    (prisma.annotation.delete as any).mockRejectedValue({ code: "P2025" });

    const updated = await annotationService.update("missing_id", {
      note: "Updated",
    });
    const deleted = await annotationService.delete("missing_id");

    expect(updated).toBeNull();
    expect(deleted).toBe(false);
  });

  it("persists and retrieves AI summaries via Prisma when DATABASE_URL is set", async () => {
    (prisma.website.upsert as any).mockResolvedValue({
      id: "site_1",
      url: "https://react.dev/learn",
      title: "Learn React",
      domain: "react.dev",
    });
    (prisma.summary.create as any).mockResolvedValue({
      id: "sum_db_1",
      mode: "study",
      content: "# Mock Summary\n\nKey point.",
      createdAt: now,
      website: { url: "https://react.dev/learn", title: "Learn React" },
    });
    (prisma.summary.findFirst as any).mockResolvedValue({
      id: "sum_db_1",
      mode: "study",
      content: "# Mock Summary\n\nKey point.",
      createdAt: now,
      website: { url: "https://react.dev/learn", title: "Learn React" },
    });

    const created = await summaryService.generateSummary({
      url: "https://react.dev/learn",
      title: "Learn React",
      textContent: "React components render based on state snapshots.",
      mode: "study",
    });

    expect(prisma.website.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.summary.create).toHaveBeenCalledTimes(1);
    expect(created.id).toBe("sum_db_1");

    const fetched = await summaryService.getById("sum_db_1");
    expect(fetched).not.toBeNull();
    expect(fetched!.mode).toBe("study");
  });

  it("falls back to in-memory storage when DATABASE_URL is not configured", async () => {
    (env as { DATABASE_URL?: string }).DATABASE_URL = undefined;

    const created = await annotationService.create({
      url: "https://example.com/fallback",
      pageTitle: "Fallback Page",
      selectedText: "In-memory text",
      color: "blue",
      anchor: {
        startContainerPath: "p",
        endContainerPath: "p",
        startOffset: 0,
        endOffset: 14,
        exactText: "In-memory text",
      },
    });

    expect(prisma.annotation.create).not.toHaveBeenCalled();
    expect(created.id).toContain("backend_ann_");

    const list = await annotationService.getAll("https://example.com/fallback");
    expect(list.some((a) => a.id === created.id)).toBe(true);
  });

  it("scopes Prisma queries and writes by clientId when provided", async () => {
    (prisma.website.upsert as any).mockResolvedValue({
      id: "site_1",
      url: "https://react.dev/learn",
      title: "Learn React",
      domain: "react.dev",
    });
    (prisma.annotation.create as any).mockResolvedValue({
      id: "ann_scoped_1",
      selectedText: "Scoped text",
      note: null,
      color: "yellow",
      anchor: { exactText: "Scoped text" },
      createdAt: now,
      updatedAt: now,
      website: { url: "https://react.dev/learn", title: "Learn React" },
    });
    (prisma.annotation.findMany as any).mockResolvedValue([]);
    (prisma.annotation.findFirst as any).mockResolvedValue(null);
    (prisma.annotation.deleteMany as any).mockResolvedValue({ count: 0 });

    await annotationService.create(
      {
        url: "https://react.dev/learn",
        pageTitle: "Learn React",
        selectedText: "Scoped text",
        color: "yellow",
        anchor: {
          startContainerPath: "p",
          endContainerPath: "p",
          startOffset: 0,
          endOffset: 11,
          exactText: "Scoped text",
        },
      },
      "client-uuid-1111",
    );

    expect(prisma.annotation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ clientId: "client-uuid-1111" }),
      }),
    );

    await annotationService.getAll(undefined, "client-uuid-1111");
    expect(prisma.annotation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { clientId: "client-uuid-1111" },
      }),
    );

    const updated = await annotationService.update(
      "ann_scoped_1",
      { note: "Hijack" },
      "other-client-2222",
    );
    expect(updated).toBeNull();
    expect(prisma.annotation.update).not.toHaveBeenCalled();

    const deleted = await annotationService.delete(
      "ann_scoped_1",
      "other-client-2222",
    );
    expect(deleted).toBe(false);
    expect(prisma.annotation.deleteMany).toHaveBeenCalledWith({
      where: { id: "ann_scoped_1", clientId: "other-client-2222" },
    });
  });
});

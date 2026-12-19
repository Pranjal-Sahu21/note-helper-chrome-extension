import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import { app } from "../src/app";
import { env } from "../src/config/env";

vi.mock("../src/ai/llm/groq", () => ({
  summarizeContent: vi
    .fn()
    .mockResolvedValue("# Integration Summary\n\n- Key takeaway"),
}));

vi.mock("msedge-tts", () => ({
  OUTPUT_FORMAT: {
    AUDIO_24KHZ_48KBITRATE_MONO_MP3: "audio-24khz-48kbitrate-mono-mp3",
  },
  MsEdgeTTS: class {
    setMetadata = vi.fn().mockResolvedValue(undefined);
    toStream = vi.fn().mockReturnValue({
      audioStream: {
        on(event: string, cb: (arg?: unknown) => void) {
          if (event === "data") cb(Buffer.from("FAKE_MP3_BYTES"));
          if (event === "end") cb();
        },
      },
    });
    close = vi.fn();
  },
}));

describe("Backend HTTP Integration Tests", () => {
  const clientA = "client-alpha-1111";
  const clientB = "client-beta-2222";

  beforeEach(() => {
    // Run against deterministic in-memory fallback instead of external Neon DB
    (env as { DATABASE_URL?: string }).DATABASE_URL = undefined;
  });

  it("supports full Annotations CRUD lifecycle with x-client-id isolation", async () => {
    const createRes = await request(app)
      .post("/api/annotations")
      .set("x-client-id", clientA)
      .send({
        url: "https://example.com/article",
        pageTitle: "Example Article",
        selectedText: "Structured logging with Pino",
        note: "Initial note",
        color: "yellow",
        anchor: {
          startContainerPath: "article > p:nth-of-type(1)",
          endContainerPath: "article > p:nth-of-type(1)",
          startOffset: 0,
          endOffset: 28,
          exactText: "Structured logging with Pino",
        },
      });

    expect(createRes.status).toBe(201);
    expect(createRes.headers["x-request-id"]).toBeTruthy();
    expect(createRes.headers["ratelimit-limit"]).toBeTruthy();
    const createdId = createRes.body.id as string;
    expect(createdId).toBeTruthy();
    expect(createRes.body.selectedText).toBe("Structured logging with Pino");

    // Client A sees the annotation; Client B does not
    const listA = await request(app)
      .get("/api/annotations")
      .set("x-client-id", clientA);
    expect(listA.status).toBe(200);
    expect(listA.body.some((a: { id: string }) => a.id === createdId)).toBe(true);

    const listB = await request(app)
      .get("/api/annotations")
      .set("x-client-id", clientB);
    expect(listB.status).toBe(200);
    expect(listB.body.some((a: { id: string }) => a.id === createdId)).toBe(false);

    // Client B cannot read, update, or delete Client A's annotation
    const getByIdB = await request(app)
      .get(`/api/annotations/${createdId}`)
      .set("x-client-id", clientB);
    expect(getByIdB.status).toBe(404);

    const patchB = await request(app)
      .patch(`/api/annotations/${createdId}`)
      .set("x-client-id", clientB)
      .send({ note: "Unauthorized edit" });
    expect(patchB.status).toBe(404);

    const deleteB = await request(app)
      .delete(`/api/annotations/${createdId}`)
      .set("x-client-id", clientB);
    expect(deleteB.status).toBe(404);

    // Client A can read, update, and delete its annotation
    const patchA = await request(app)
      .patch(`/api/annotations/${createdId}`)
      .set("x-client-id", clientA)
      .send({ note: "Updated note", color: "green" });
    expect(patchA.status).toBe(200);
    expect(patchA.body.note).toBe("Updated note");
    expect(patchA.body.color).toBe("green");

    const deleteA = await request(app)
      .delete(`/api/annotations/${createdId}`)
      .set("x-client-id", clientA);
    expect(deleteA.status).toBe(200);
    expect(deleteA.body).toEqual({ success: true });

    const getAfterDelete = await request(app)
      .get(`/api/annotations/${createdId}`)
      .set("x-client-id", clientA);
    expect(getAfterDelete.status).toBe(404);
  });

  it("enforces Zod validation, x-client-id format, CORS, and 404 handling", async () => {
    const invalidPayload = await request(app)
      .post("/api/annotations")
      .set("x-client-id", clientA)
      .send({ url: "not-a-url" });
    expect(invalidPayload.status).toBe(400);
    expect(invalidPayload.body.error).toBe("Validation Error");

    const badClientId = await request(app)
      .get("/api/annotations")
      .set("x-client-id", "invalid!header");
    expect(badClientId.status).toBe(400);

    const blockedOrigin = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(blockedOrigin.status).toBe(403);

    const notFound = await request(app).get("/api/nonexistent-route");
    expect(notFound.status).toBe(404);
  });

  it("creates and retrieves AI summaries scoped by x-client-id", async () => {
    const createRes = await request(app)
      .post("/api/summaries")
      .set("x-client-id", clientA)
      .send({
        url: "https://example.com/post",
        title: "Example Post",
        textContent: "This is a sufficiently long article body for summarization testing.",
        mode: "study",
      });

    expect(createRes.status).toBe(201);
    const summaryId = createRes.body.id as string;
    expect(createRes.body.content).toContain("Integration Summary");

    const getA = await request(app)
      .get(`/api/summaries/${summaryId}`)
      .set("x-client-id", clientA);
    expect(getA.status).toBe(200);
    expect(getA.body.mode).toBe("study");

    const getB = await request(app)
      .get(`/api/summaries/${summaryId}`)
      .set("x-client-id", clientB);
    expect(getB.status).toBe(404);
  });

  it("handles /api/sync and /api/audio endpoints with x-client-id scoping", async () => {
    const syncRes = await request(app)
      .post("/api/sync")
      .set("x-client-id", clientA)
      .send({
        annotations: [],
        notes: [],
        summaries: [],
      });
    expect(syncRes.status).toBe(200);
    expect(syncRes.body).toEqual({
      synced: { annotations: 0, notes: 0, summaries: 0 },
      skipped: { annotations: 0, notes: 0, summaries: 0 },
    });

    // Missing summary returns 404
    const missingAudioRes = await request(app)
      .post("/api/audio")
      .set("x-client-id", clientA)
      .send({ summaryId: "nonexistent_summary" });
    expect(missingAudioRes.status).toBe(404);

    // Create a summary for clientA and generate its audio metadata/script
    const sumRes = await request(app)
      .post("/api/summaries")
      .set("x-client-id", clientA)
      .send({
        url: "https://example.com/audio-post",
        title: "Audio Post",
        textContent: "This is a sufficiently long article body for audio summary testing.",
        mode: "quick",
      });
    expect(sumRes.status).toBe(201);

    const audioRes = await request(app)
      .post("/api/audio")
      .set("x-client-id", clientA)
      .send({ summaryId: sumRes.body.id });
    expect(audioRes.status).toBe(201);
    expect(audioRes.body.summaryId).toBe(sumRes.body.id);
    expect(audioRes.body.speechText).toContain("Integration Summary");
    expect(audioRes.body.duration).toBeGreaterThan(0);

    const getAudioA = await request(app)
      .get(`/api/audio/${audioRes.body.id}`)
      .set("x-client-id", clientA);
    expect(getAudioA.status).toBe(200);
    expect(getAudioA.body.id).toBe(audioRes.body.id);

    const getAudioB = await request(app)
      .get(`/api/audio/${audioRes.body.id}`)
      .set("x-client-id", clientB);
    expect(getAudioB.status).toBe(404);

    // Synthesize MP3 audio directly from Markdown content (en-IN-NeerjaNeural)
    const synthRes = await request(app)
      .post("/api/audio/synthesize")
      .set("x-client-id", clientA)
      .send({ content: "# Test Heading\n\nHello world." });
    expect(synthRes.status).toBe(200);
    expect(synthRes.headers["content-type"]).toContain("audio/mpeg");
    expect(synthRes.body.length).toBeGreaterThan(0);

    // Reject empty content
    const badContentRes = await request(app)
      .post("/api/audio/synthesize")
      .send({ content: "" });
    expect(badContentRes.status).toBe(400);
  });
});

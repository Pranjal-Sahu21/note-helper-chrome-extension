import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/app";

describe("Backend Health Endpoint", () => {
  it("GET /api/health should return status ok", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("status", "ok");
    expect(response.body).toHaveProperty("timestamp");
    expect(response.body).toHaveProperty("uptime");
  });
});

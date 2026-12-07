import { describe, it, expect, vi } from "vitest";
import { Request, Response } from "express";
import { createRateLimiter } from "../src/middleware/rate-limit.middleware";
import { createSummarySchema } from "../src/validators/summary.validator";

function createMockReqRes(ip = "192.0.2.1", path = "/summaries") {
  const headers: Record<string, string> = {};
  const req = {
    ip,
    path,
    headers: {},
    socket: { remoteAddress: ip },
  } as unknown as Request;

  const res = {
    statusCode: 200,
    body: undefined as unknown,
    setHeader: vi.fn((key: string, val: string) => {
      headers[key] = val;
    }),
    status: vi.fn(function (this: any, code: number) {
      this.statusCode = code;
      return this;
    }),
    json: vi.fn(function (this: any, data: unknown) {
      this.body = data;
      return this;
    }),
  } as unknown as Response & { statusCode: number; body: any };

  return { req, res, headers };
}

describe("Rate Limiter Middleware", () => {
  it("allows requests within limit and blocks with 429 once exceeded", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });

    for (let i = 0; i < 2; i++) {
      const { req, res } = createMockReqRes("10.0.0.1");
      const next = vi.fn();
      limiter(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    }

    const { req, res, headers } = createMockReqRes("10.0.0.1");
    const next = vi.fn();
    limiter(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(429);
    expect(res.body.error).toBe("Too Many Requests");
    expect(headers["RateLimit-Limit"]).toBe("2");
    expect(headers["RateLimit-Remaining"]).toBe("0");
    expect(headers["Retry-After"]).toBeDefined();
  });

  it("skips rate limiting when skip predicate returns true", () => {
    const limiter = createRateLimiter({
      windowMs: 60_000,
      max: 1,
      skip: (req) => req.path === "/health",
    });

    for (let i = 0; i < 3; i++) {
      const { req, res } = createMockReqRes("10.0.0.2", "/health");
      const next = vi.fn();
      limiter(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    }
  });
});

describe("Summary Validator Request Limits", () => {
  it("rejects textContent exceeding 50,000 characters", () => {
    const result = createSummarySchema.safeParse({
      url: "https://example.com/long-article",
      title: "Long Article",
      textContent: "a".repeat(50_001),
      mode: "quick",
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid summary payload within limits", () => {
    const result = createSummarySchema.safeParse({
      url: "https://example.com/article",
      title: "Valid Article",
      textContent: "This is a valid article with enough content to summarize.",
      mode: "study",
    });
    expect(result.success).toBe(true);
  });
});

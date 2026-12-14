import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { logger } from "../src/utils/logger";
import { requestLoggerMiddleware } from "../src/middleware/request-logger.middleware";

describe("Structured Pino Logging", () => {
  it("exposes a configured Pino logger instance", () => {
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.error).toBe("function");
    expect(typeof logger.child).toBe("function");
  });

  it("attaches x-request-id and req.log via pino-http middleware", async () => {
    const app = express();
    app.use(requestLoggerMiddleware);
    app.get("/ping", (req, res) => {
      res.status(200).json({ hasLog: typeof req.log?.info === "function", id: req.id });
    });

    const res = await request(app).get("/ping");
    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.body.hasLog).toBe(true);
    expect(res.body.id).toBe(res.headers["x-request-id"]);

    const customRes = await request(app)
      .get("/ping")
      .set("x-request-id", "custom-trace-123");
    expect(customRes.headers["x-request-id"]).toBe("custom-trace-123");
    expect(customRes.body.id).toBe("custom-trace-123");
  });
});

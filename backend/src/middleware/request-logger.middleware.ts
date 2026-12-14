import crypto from "node:crypto";
import pinoHttp from "pino-http";
import { logger } from "../utils/logger";

export const requestLoggerMiddleware = pinoHttp({
  logger,
  genReqId(req, res) {
    const existing = req.headers["x-request-id"];
    const id =
      typeof existing === "string" && existing.trim()
        ? existing.trim()
        : crypto.randomUUID();
    res.setHeader("x-request-id", id);
    return id;
  },
  customLogLevel(_req, res, err) {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  customProps(req) {
    const clientId = req.headers["x-client-id"];
    return typeof clientId === "string" && clientId.trim()
      ? { clientId: clientId.trim() }
      : {};
  },
  customSuccessMessage(req, res) {
    return `${req.method} ${req.url} ${res.statusCode}`;
  },
  customErrorMessage(req, res, err) {
    return `${req.method} ${req.url} ${res.statusCode} - ${err.message}`;
  },
});

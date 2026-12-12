import { Request } from "express";
import { AppError } from "./app-error";

const CLIENT_ID_RE = /^[a-zA-Z0-9_-]{8,128}$/;

/**
 * Extracts and validates the anonymous per-browser `x-client-id` header.
 * Returns `undefined` when omitted so non-scoped/legacy callers remain compatible.
 */
export function extractClientId(req: Request): string | undefined {
  const raw = req.header("x-client-id");
  if (!raw) return undefined;

  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (!CLIENT_ID_RE.test(trimmed)) {
    throw new AppError(400, "Bad Request", "Invalid x-client-id header format");
  }

  return trimmed;
}

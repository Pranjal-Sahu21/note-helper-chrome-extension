import { CorsOptions } from "cors";
import { env } from "./env";
import { AppError } from "../utils/app-error";

const CHROME_EXTENSION_ORIGIN_RE = /^chrome-extension:\/\/([a-p]{32}|[a-z]{32})$/;
const LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function parseCsv(value?: string): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function isOriginAllowed(origin?: string): boolean {
  // Allow non-browser requests (health checks, curl, server-to-server)
  if (!origin) return true;

  const allowedOrigins = new Set<string>([
    env.FRONTEND_URL,
    ...parseCsv(env.ALLOWED_ORIGINS),
  ]);

  if (allowedOrigins.has(origin)) {
    return true;
  }

  if (env.NODE_ENV !== "production" && LOCALHOST_ORIGIN_RE.test(origin)) {
    return true;
  }

  const extMatch = origin.match(CHROME_EXTENSION_ORIGIN_RE);
  if (extMatch) {
    const allowedIds = parseCsv(env.ALLOWED_EXTENSION_IDS);
    if (allowedIds.length === 0) {
      return true;
    }
    return allowedIds.includes(extMatch[1]);
  }

  return false;
}

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }
    callback(
      new AppError(403, "Forbidden", `Origin "${origin}" is not allowed by CORS policy`),
    );
  },
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-client-id"],
  maxAge: 86400,
};

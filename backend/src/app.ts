import express from "express";
import cors from "cors";
import helmet from "helmet";
import routes from "./routes";
import { env } from "./config/env";
import { corsOptions } from "./config/cors";
import { errorMiddleware } from "./middleware/error.middleware";
import { notFoundMiddleware } from "./middleware/not-found.middleware";
import { requestLoggerMiddleware } from "./middleware/request-logger.middleware";
import { createRateLimiter } from "./middleware/rate-limit.middleware";

export const app = express();

// Trust reverse proxy headers (e.g., Render) for accurate client IP rate limiting
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "256kb" }));
app.use(requestLoggerMiddleware);

const apiRateLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  message: "Too many API requests from this IP. Please try again later.",
  skip: (req) => req.path === "/health",
});

// Mount API routes under /api namespace
app.use("/api", apiRateLimiter, routes);

// 404 Handler
app.use(notFoundMiddleware);

// Global Error Handler
app.use(errorMiddleware);

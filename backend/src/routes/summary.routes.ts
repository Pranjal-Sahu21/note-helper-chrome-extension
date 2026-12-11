import { Router, Request, Response, NextFunction } from "express";
import {
  generateSummary,
  getSummaries,
  getSummaryById,
} from "../controllers/summary.controller";
import { createSummarySchema } from "../validators/summary.validator";
import { createRateLimiter } from "../middleware/rate-limit.middleware";
import { requestTimeout } from "../middleware/timeout.middleware";
import { env } from "../config/env";

const router = Router();

const aiSummaryRateLimiter = createRateLimiter({
  windowMs: env.AI_RATE_LIMIT_WINDOW_MS,
  max: env.AI_RATE_LIMIT_MAX,
  message: "Too many AI summary requests. Please wait a minute before trying again.",
});

const aiSummaryTimeout = requestTimeout(
  env.AI_TIMEOUT_MS + 5000,
  "AI summarization request timed out. Please try again.",
);

function validateBody(schema: typeof createSummarySchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

router.get("/summaries", getSummaries);
router.post(
  "/summaries",
  aiSummaryRateLimiter,
  aiSummaryTimeout,
  validateBody(createSummarySchema),
  generateSummary,
);
router.get("/summaries/:id", getSummaryById);

export default router;

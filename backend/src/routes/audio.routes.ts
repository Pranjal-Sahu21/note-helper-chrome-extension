import { Router, Request, Response, NextFunction } from "express";
import { ZodTypeAny } from "zod";
import {
  generateAudio,
  getAudioById,
  synthesizeAudio,
} from "../controllers/audio.controller";
import {
  createAudioSchema,
  synthesizeAudioSchema,
} from "../validators/audio.validator";
import { createRateLimiter } from "../middleware/rate-limit.middleware";
import { requestTimeout } from "../middleware/timeout.middleware";
import { env } from "../config/env";

const router = Router();

const audioRateLimiter = createRateLimiter({
  windowMs: env.AI_RATE_LIMIT_WINDOW_MS,
  max: env.AI_RATE_LIMIT_MAX,
  message: "Too many audio synthesis requests. Please wait a moment and try again.",
});

function validateBody(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

router.post(
  "/audio/synthesize",
  audioRateLimiter,
  requestTimeout(50000, "Audio synthesis timed out. Please try again."),
  validateBody(synthesizeAudioSchema),
  synthesizeAudio,
);
router.post("/audio", validateBody(createAudioSchema), generateAudio);
router.get("/audio/:id", getAudioById);

export default router;

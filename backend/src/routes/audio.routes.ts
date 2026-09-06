import { Router, Request, Response, NextFunction } from "express";
import { generateAudio, getAudioById } from "../controllers/audio.controller";
import { createAudioSchema } from "../validators/audio.validator";

const router = Router();

function validateBody(schema: typeof createAudioSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

router.post("/audio", validateBody(createAudioSchema), generateAudio);
router.get("/audio/:id", getAudioById);

export default router;

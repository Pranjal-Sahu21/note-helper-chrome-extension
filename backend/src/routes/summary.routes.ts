import { Router, Request, Response, NextFunction } from "express";
import {
  generateSummary,
  getSummaryById,
} from "../controllers/summary.controller";
import { createSummarySchema } from "../validators/summary.validator";

const router = Router();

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

router.post("/summaries", validateBody(createSummarySchema), generateSummary);
router.get("/summaries/:id", getSummaryById);

export default router;

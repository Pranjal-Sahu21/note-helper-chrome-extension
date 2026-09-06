import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import {
  getAnnotations,
  getAnnotationById,
  createAnnotation,
  updateAnnotation,
  deleteAnnotation,
} from "../controllers/annotation.controller";
import {
  createAnnotationSchema,
  updateAnnotationSchema,
} from "../validators/annotation.validator";

const router = Router();

function validateBody(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

router.get("/annotations", getAnnotations);
router.post(
  "/annotations",
  validateBody(createAnnotationSchema),
  createAnnotation,
);
router.get("/annotations/:id", getAnnotationById);
router.patch(
  "/annotations/:id",
  validateBody(updateAnnotationSchema),
  updateAnnotation,
);
router.delete("/annotations/:id", deleteAnnotation);

export default router;

import { Router, Request, Response, NextFunction } from "express";
import { syncLocalData } from "../controllers/sync.controller";
import { syncPayloadSchema } from "../validators/sync.validator";

const router = Router();

function validateBody(schema: typeof syncPayloadSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

router.post("/sync", validateBody(syncPayloadSchema), syncLocalData);

export default router;

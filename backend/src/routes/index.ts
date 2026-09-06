import { Router } from "express";
import healthRoutes from "./health.routes";
import annotationRoutes from "./annotation.routes";
import summaryRoutes from "./summary.routes";
import audioRoutes from "./audio.routes";

const router = Router();

router.use(healthRoutes);
router.use(annotationRoutes);
router.use(summaryRoutes);
router.use(audioRoutes);

export default router;

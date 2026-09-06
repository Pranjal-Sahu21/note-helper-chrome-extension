import { Request, Response, NextFunction } from "express";
import { summaryService } from "../services/summary.service";

export async function generateSummary(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await summaryService.generateSummary(req.body);
    res.status(501).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getSummaryById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await summaryService.getById(req.params.id);
    res.status(501).json(result);
  } catch (error) {
    next(error);
  }
}

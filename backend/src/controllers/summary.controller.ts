import { Request, Response, NextFunction } from "express";
import { summaryService } from "../services/summary.service";
import { extractClientId } from "../utils/client-id";

export async function generateSummary(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const result = await summaryService.generateSummary(req.body, clientId);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getSummaries(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const urlFilter = req.query.url as string | undefined;
    const clientId = extractClientId(req);
    const summaries = await summaryService.getAll(urlFilter, clientId);
    res.status(200).json(summaries);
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
    const clientId = extractClientId(req);
    const result = await summaryService.getById(req.params.id, clientId);
    if (!result) {
      res.status(404).json({ error: "Summary not found" });
      return;
    }
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

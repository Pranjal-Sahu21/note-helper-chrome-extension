import { Request, Response, NextFunction } from "express";
import { syncService } from "../services/sync.service";

export async function syncLocalData(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await syncService.syncAll(req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

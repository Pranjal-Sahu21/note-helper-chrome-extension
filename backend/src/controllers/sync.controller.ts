import { Request, Response, NextFunction } from "express";
import { syncService } from "../services/sync.service";
import { extractClientId } from "../utils/client-id";

export async function syncLocalData(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const result = await syncService.syncAll(req.body, clientId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

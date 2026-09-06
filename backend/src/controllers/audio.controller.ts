import { Request, Response, NextFunction } from "express";
import { audioService } from "../services/audio.service";

export async function generateAudio(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await audioService.generateAudio(req.body);
    res.status(501).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getAudioById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await audioService.getById(req.params.id);
    res.status(501).json(result);
  } catch (error) {
    next(error);
  }
}
